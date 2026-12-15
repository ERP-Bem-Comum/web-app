import type { ReactNode } from 'react'

import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { formatMask, unmask, type InputMask } from '#shared/ui/index.ts'
import { BankSelect, isUnknownBank } from '#shared/ui/brand/bank-select.component.tsx'
import { BANK_LABELS, BANK_UNKNOWN_HINT } from '#modules/partners/client/shared/bank-select-labels.ts'
import { derivePixKey } from '#modules/partners/client/domain/derive-pix-key.ts'
import { PwdTypesChecklist } from '#modules/partners/client/shared/pwd-types-checklist.component.tsx'
import {
  UsersIcon,
  FileTextIcon,
  WalletIcon,
  HeartHandshakeIcon,
  HeartPulseIcon,
  MapPinIcon,
  ChevronDownIcon,
} from '#shared/ui/icons/index.ts'
import {
  sectionCard,
  sectionHeader,
  sectionIcon,
  sectionH2,
  sectionBody,
  grid,
  colSpanFull,
  field,
  fieldHighlight,
  fieldLabel,
  control,
  input,
  select,
  chevron,
  textarea,
  hint,
  controlError,
  fieldError,
} from '#shared/ui/brand/brand-form.css.ts'

import {
  OCCUPATION_AREAS,
  EMPLOYMENT_RELATIONSHIPS,
  GENDER_IDENTITY_OPTIONS,
  GENDER_IDENTITY_OTHER,
  RACES,
  EDUCATION_LEVELS,
  EDUCATION_LEVEL_OPTIONS,
  selectableWithCurrent,
  FOOD_CATEGORIES,
  MARITAL_STATUSES,
  PWD_ANSWERS,
  PWD_TYPES,
  PWD_TYPE_OTHER,
  togglePwdType,
  PIX_KEY_TYPES,
  isPixKeyType,
  BR_UF,
  type CollaboratorDetailFormController,
  type CollaboratorDetailFormState,
  type LockedPersonalFields,
} from './collaborator-detail-form.controller.ts'

const t = createTranslator(ptBR)

// Campos de TEXTO do form — os únicos que `txt`/`sel` desenham (os tipos de PcD são lista: checklist própria).
type TextKey = {
  [K in keyof CollaboratorDetailFormState]: CollaboratorDetailFormState[K] extends string ? K : never
}[keyof CollaboratorDetailFormState]

export type CollaboratorDetailContentProps = Readonly<{
  controller: CollaboratorDetailFormController
  editing: boolean
  showComplete: boolean
  preTitle: string
  /**
   * Quais dados pessoais já estão GRAVADOS (spec 124): travam no modo Editar — dado gravado não muda (P.O.,
   * 12/10), como o CPF. O que ainda FALTA segue editável e é preenchido pelo PUT (P.O., 19/10;
   * core-api#1070). Vem do detalhe carregado, nunca do form (senão travaria ao digitar). Opcional: ausente =
   * nada travado.
   */
  lockedPersonal?: LockedPersonalFields
}>

// Wrapper de <select> "brand": appearance:none + chevron desenhado (o mock remove a seta nativa).
function SelectControl({
  id,
  value,
  ariaLabel,
  disabled,
  invalid = false,
  onChange,
  children,
}: {
  id: string
  value: string
  ariaLabel?: string
  disabled: boolean
  invalid?: boolean
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void
  children: ReactNode
}): ReactNode {
  return (
    <div className={control}>
      <select
        id={id}
        className={`${select} ${invalid ? controlError : ''}`}
        value={value}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onChange={onChange}
      >
        {children}
      </select>
      <span className={chevron}>
        <ChevronDownIcon size={16} />
      </span>
    </div>
  )
}

export function CollaboratorDetailContent({
  controller: c,
  editing,
  showComplete,
  preTitle,
  lockedPersonal,
}: CollaboratorDetailContentProps): ReactNode {
  const isInvalid = (key: string): boolean => c.errors[key] === true
  const invalidMsg = (key: string): string | null => {
    if (c.errors[key] !== true) return null
    return key === 'pixKey.key' && c.pixKeyError !== null
      ? t(`partners.pixKey.refusal.${c.pixKeyError}`)
      : t('partners.collaborators.form.invalid')
  }

  // Campo de texto. `readOnly` força desabilitado (ex.: CPF travado); senão segue `editing`.
  // `errorKey` liga o campo ao erro de validação do controller (banco/PIX spec 120, território spec 121).
  const txt = (
    key: TextKey,
    label: string,
    opts?: {
      type?: 'text' | 'email' | 'date'
      mask?: InputMask
      placeholder?: string
      readOnly?: boolean
      /** Explicação mostrada no modo Editar quando o campo fica travado (o porquê, não só o cinza). */
      lockedHint?: string
      errorKey?: string
      /** Campo que acabou de aparecer: halo que some sozinho em ~3s (só no Editar, quando o usuário o abriu). */
      highlight?: boolean
    },
  ): ReactNode => {
    const disabled = opts?.readOnly === true ? true : !editing
    const display = opts?.mask !== undefined ? formatMask(opts.mask, c.state[key]) : c.state[key]
    return (
      <div className={opts?.highlight === true && editing ? `${field} ${fieldHighlight}` : field}>
        <label htmlFor={`cd-${key}`} className={fieldLabel}>
          {label}
        </label>
        <input
          id={`cd-${key}`}
          type={opts?.type ?? 'text'}
          className={`${input} ${opts?.errorKey !== undefined && isInvalid(opts.errorKey) ? controlError : ''}`}
          placeholder={opts?.placeholder}
          value={display}
          disabled={disabled}
          inputMode={opts?.mask !== undefined ? 'numeric' : undefined}
          onChange={(e) => {
            c.setField(key, opts?.mask !== undefined ? unmask(e.target.value, opts.mask) : e.target.value)
          }}
        />
        {editing && opts?.readOnly === true && opts.lockedHint !== undefined ? (
          <span className={hint}>{opts.lockedHint}</span>
        ) : null}
        {opts?.errorKey !== undefined && invalidMsg(opts.errorKey) !== null ? (
          <span className={fieldError}>{invalidMsg(opts.errorKey)}</span>
        ) : null}
      </div>
    )
  }

  const sel = (
    key: TextKey,
    label: string,
    options: readonly Readonly<{ value: string; label: string }>[],
    opts?: { readOnly?: boolean; lockedHint?: string; errorKey?: string },
  ): ReactNode => {
    const disabled = opts?.readOnly === true ? true : !editing
    const invalid = opts?.errorKey !== undefined && isInvalid(opts.errorKey)
    return (
      <div className={field}>
        <label htmlFor={`cd-${key}`} className={fieldLabel}>
          {label}
        </label>
        <SelectControl
          id={`cd-${key}`}
          value={c.state[key]}
          ariaLabel={label}
          disabled={disabled}
          invalid={invalid}
          onChange={(e) => {
            c.setField(key, e.target.value)
          }}
        >
          <option value="">{t('partners.collaborators.form.select')}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectControl>
        {editing && opts?.readOnly === true && opts.lockedHint !== undefined ? (
          <span className={hint}>{opts.lockedHint}</span>
        ) : null}
        {opts?.errorKey !== undefined && invalidMsg(opts.errorKey) !== null ? (
          <span className={fieldError}>{invalidMsg(opts.errorKey)}</span>
        ) : null}
      </div>
    )
  }

  // Dado pessoal já gravado (spec 124): mesmo tratamento do CPF — desativado e dizendo o porquê. Vazio segue livre.
  const immutable = (locked: boolean | undefined) =>
    locked === true
      ? { readOnly: true, lockedHint: t('partners.collaborators.form.personalLocked') }
      : undefined

  const ufOptions = BR_UF.map((u) => ({ value: u.sigla, label: `${u.sigla} — ${u.nome}` }))
  const areaOptions = OCCUPATION_AREAS.map((a) => ({
    value: a,
    label: t(`partners.collaborators.area.${a}`),
  }))
  const vinculoOptions = EMPLOYMENT_RELATIONSHIPS.map((v) => ({
    value: v,
    label: t(`partners.collaborators.employment.${v}`),
  }))
  const simNao = [
    { value: 'sim', label: t('partners.collaborators.detail.experience.yes') },
    { value: 'nao', label: t('partners.collaborators.detail.experience.no') },
  ]
  // Raça: só as 5 categorias do IBGE (trim de PREFIRO_NAO_RESPONDER) — front-only, enum não muda.
  const raceOptions = RACES.filter((v) => v !== 'PREFIRO_NAO_RESPONDER').map((v) => ({
    value: v,
    label: t(`partners.collaborators.race.${v}`),
  }))
  // "Educação Infantil" saiu do seletor (spec 126); quem já tem o valor gravado continua vendo ele.
  const educationOptions = selectableWithCurrent(
    EDUCATION_LEVEL_OPTIONS,
    EDUCATION_LEVELS,
    c.state.education,
  ).map((v) => ({
    value: v,
    label: t(`partners.collaborators.education.${v}`),
  }))
  const foodOptions = FOOD_CATEGORIES.map((v) => ({ value: v, label: t(`partners.collaborators.food.${v}`) }))
  // Identidade de Gênero substitui o antigo "Sexo (F/M)" na tela (spec 122). Opções na redação do cliente.
  const genderOptions = GENDER_IDENTITY_OPTIONS.map((v) => ({
    value: v,
    label: t(`partners.collaborators.gender.${v}`),
  }))
  const maritalOptions = MARITAL_STATUSES.map((v) => ({
    value: v,
    label: t(`partners.collaborators.detail.marital.${v}`),
  }))
  // Pessoa com Deficiência (spec 131) — redação do cliente.
  const pwdAnswerOptions = PWD_ANSWERS.map((v) => ({
    value: v,
    label: t(`partners.collaborators.pwd.answer.${v}`),
  }))
  const pwdTypeOptions = PWD_TYPES.map((v) => ({
    value: v,
    label: t(`partners.collaborators.pwd.type.${v}`),
  }))
  const pwdLock =
    lockedPersonal?.pwd === true
      ? { readOnly: true, lockedHint: t('partners.collaborators.pwd.locked') }
      : undefined

  return (
    <>
      <section className={sectionCard}>
        <div className={sectionHeader}>
          <span className={sectionIcon}>
            <UsersIcon size={17} />
          </span>
          <h2 className={sectionH2}>{preTitle}</h2>
        </div>
        <div className={sectionBody}>
          <div className={grid}>
            {txt('name', t('partners.collaborators.form.name'))}
            {txt('email', t('partners.collaborators.form.email'), { type: 'email' })}
            {sel('occupationArea', t('partners.collaborators.form.occupationArea'), areaOptions)}
            {txt('role', t('partners.collaborators.form.role'))}
            {txt('startOfContract', t('partners.collaborators.form.startOfContract'), { type: 'date' })}
            {sel(
              'employmentRelationship',
              t('partners.collaborators.form.employmentRelationship'),
              vinculoOptions,
            )}
            {/* CPF travado no detalhe (decisão da P.O., 05/10): é a identidade do colaborador e não se edita
                depois do cadastro — nem por quem tem `collaborator:edit-sensitive`. O save segue enviando o CPF
                original, que o PUT total exige. */}
            {txt('cpf', t('partners.collaborators.form.cpf'), {
              mask: 'cpf',
              readOnly: true,
              lockedHint: t('partners.collaborators.form.cpfLocked'),
            })}
          </div>
        </div>
      </section>

      {/* Território (#42) — editável no modo Editar (spec 121, core-api#1053), em pré-cadastrado e
          cadastrado. Substituir pode; apagar não (decisão da P.O.) — esvaziar os dois marca o grupo. */}
      <section className={sectionCard}>
        <div className={sectionHeader}>
          <span className={sectionIcon}>
            <MapPinIcon size={17} />
          </span>
          <h2 className={sectionH2}>{t('partners.collaborators.form.section.territory')}</h2>
        </div>
        <div className={sectionBody}>
          <div className={grid}>
            {isInvalid('territory.removal') ? (
              <span className={`${fieldError} ${colSpanFull}`} role="alert">
                {t('partners.collaborators.form.territoryRemovalBlocked')}
              </span>
            ) : null}
            {sel('uf', t('partners.collaborators.form.uf'), ufOptions, { errorKey: 'territory.uf' })}
            {txt('municipality', t('partners.collaborators.form.municipality'), {
              errorKey: 'territory.municipality',
            })}
          </div>
        </div>
      </section>

      {/* Dados Bancários + PIX (#40) — editáveis no modo Editar (spec 120, core-api#1029), como no
          Fornecedor. Banco pelo CÓDIGO (a remessa CNAB precisa dos 3 dígitos). Fora do modo Editar
          ficam somente leitura (vazios quando o colaborador não tem payment-target). */}
      <section className={sectionCard}>
        <div className={sectionHeader}>
          <span className={sectionIcon}>
            <WalletIcon size={17} />
          </span>
          <h2 className={sectionH2}>{t('partners.collaborators.form.section.bank')}</h2>
        </div>
        <div className={sectionBody}>
          <div className={grid}>
            {isInvalid('bankAccount.removal') ? (
              <span className={`${fieldError} ${colSpanFull}`} role="alert">
                {t('partners.collaborators.form.bankRemovalBlocked')}
              </span>
            ) : null}
            <div className={field}>
              <label htmlFor="cd-bank" className={fieldLabel}>
                {t('partners.collaborators.form.bank')}
              </label>
              <BankSelect
                id="cd-bank"
                value={c.state.bank}
                labels={BANK_LABELS}
                invalid={isInvalid('bankAccount.bank')}
                disabled={!editing}
                ariaLabel={t('partners.collaborators.form.bank')}
                onChange={(code) => {
                  c.setField('bank', code)
                }}
              />
              {invalidMsg('bankAccount.bank') !== null ? (
                <span className={fieldError}>{invalidMsg('bankAccount.bank')}</span>
              ) : isUnknownBank(c.state.bank) ? (
                <span className={fieldError}>{BANK_UNKNOWN_HINT}</span>
              ) : null}
            </div>
            {txt('agency', t('partners.collaborators.form.agency'), {
              mask: 'agency',
              errorKey: 'bankAccount.agency',
            })}
            {txt('accountNumber', t('partners.collaborators.form.accountNumber'), {
              errorKey: 'bankAccount.accountNumber',
            })}
            {txt('checkDigit', t('partners.collaborators.form.checkDigit'), {
              errorKey: 'bankAccount.checkDigit',
            })}
            {isInvalid('pixKey.removal') ? (
              <span className={`${fieldError} ${colSpanFull}`} role="alert">
                {t('partners.collaborators.form.pixRemovalBlocked')}
              </span>
            ) : null}
            <div className={field}>
              <label htmlFor="cd-pix-type" className={fieldLabel}>
                {t('partners.collaborators.form.pixKeyType')}
              </label>
              <SelectControl
                id="cd-pix-type"
                value={c.state.pixKeyType}
                ariaLabel={t('partners.collaborators.form.pixKeyType')}
                disabled={!editing}
                onChange={(e) => {
                  if (isPixKeyType(e.target.value)) {
                    c.setField('pixKeyType', e.target.value)
                    // A chave vem do dado correspondente do colaborador (CPF travado → sempre o do cadastro).
                    c.setField(
                      'pixKey',
                      derivePixKey(e.target.value, {
                        document: c.state.cpf,
                        email: c.state.email,
                        telephone: c.state.telephone,
                      }),
                    )
                  }
                }}
              >
                {PIX_KEY_TYPES.map((k) => (
                  <option key={k} value={k}>
                    {t(`partners.collaborators.pix.${k}`)}
                  </option>
                ))}
              </SelectControl>
            </div>
            {txt('pixKey', t('partners.collaborators.form.pixKey'), { errorKey: 'pixKey.key' })}
          </div>
        </div>
      </section>

      {showComplete ? (
        <>
          {/* Bloco 1 — Dados Pessoais. Sexo/Estado Civil/Experiência(duração) = GATED (ticket PROFILE-FIELDS). */}
          <section className={sectionCard}>
            <div className={sectionHeader}>
              <span className={sectionIcon}>
                <UsersIcon size={17} />
              </span>
              <h2 className={sectionH2}>{t('partners.collaborators.detail.section.personal')}</h2>
            </div>
            <div className={sectionBody}>
              <div className={grid}>
                {sel(
                  'race',
                  t('partners.collaborators.detail.field.race'),
                  raceOptions,
                  immutable(lockedPersonal?.race),
                )}
                {sel('maritalStatus', t('partners.collaborators.detail.field.maritalStatus'), maritalOptions)}
                {txt('rg', t('partners.collaborators.detail.field.rg'), immutable(lockedPersonal?.rg))}
                {txt('completeAddress', t('partners.collaborators.detail.field.completeAddress'))}
                {txt('dateOfBirth', t('partners.collaborators.detail.field.dateOfBirth'), {
                  type: 'date',
                  ...immutable(lockedPersonal?.dateOfBirth),
                })}
                {txt('telephone', t('partners.collaborators.detail.field.telephone'), { mask: 'phone' })}
                {sel('education', t('partners.collaborators.detail.field.education'), educationOptions)}
                {sel(
                  'experienceInThePublicSector',
                  t('partners.collaborators.detail.field.experience'),
                  simNao,
                )}
                {txt(
                  'publicSectorExperienceDuration',
                  t('partners.collaborators.detail.field.experienceDuration'),
                )}
                {/* Identidade de Gênero fica por ÚLTIMO (P.O., 16/10): o texto de "Outra" (core-api#1054)
                    entra na vaga ao lado sem empurrar nenhum campo da seção, e chega com um destaque. */}
                {sel(
                  'genderIdentity',
                  t('partners.collaborators.detail.field.genderIdentity'),
                  genderOptions,
                )}
                {c.state.genderIdentity === GENDER_IDENTITY_OTHER
                  ? txt(
                      'genderIdentityDescription',
                      t('partners.collaborators.detail.field.genderIdentityDescription'),
                      { highlight: true },
                    )
                  : null}
              </div>
            </div>
          </section>

          {/* Bloco 2 — Informações Familiares. */}
          <section className={sectionCard}>
            <div className={sectionHeader}>
              <span className={sectionIcon}>
                <HeartHandshakeIcon size={17} />
              </span>
              <h2 className={sectionH2}>{t('partners.collaborators.detail.section.family')}</h2>
            </div>
            <div className={sectionBody}>
              <div className={grid}>
                {sel('hasChildren', t('partners.collaborators.detail.field.hasChildren'), simNao)}
                {txt('childrenCount', t('partners.collaborators.detail.field.childrenCount'))}
                {txt('childrenAges', t('partners.collaborators.detail.field.childrenAges'), {
                  placeholder: t('partners.collaborators.detail.field.childrenAgesPlaceholder'),
                })}
              </div>
            </div>
          </section>

          {/* Bloco 3 — Saúde e Acessibilidade. PCD = GATED. */}
          <section className={sectionCard}>
            <div className={sectionHeader}>
              <span className={sectionIcon}>
                <HeartPulseIcon size={17} />
              </span>
              <h2 className={sectionH2}>{t('partners.collaborators.detail.section.health')}</h2>
            </div>
            <div className={sectionBody}>
              <div className={grid}>
                {txt('allergies', t('partners.collaborators.detail.field.allergies'))}
                {sel('foodCategory', t('partners.collaborators.detail.field.foodCategory'), foodOptions)}
                {txt(
                  'foodCategoryDescription',
                  t('partners.collaborators.detail.field.foodCategoryDescription'),
                )}
                {/* Pessoa com Deficiência (spec 131): tipos só com "Sim"; o texto só com "Outra" (molde de
                    Identidade de Gênero). Trava quando a resposta gravada está COMPLETA; incompleta segue
                    aberta para completar (P.O., 23/10). */}
                {sel(
                  'pwdAnswer',
                  t('partners.collaborators.detail.field.pwdAnswer'),
                  pwdAnswerOptions,
                  pwdLock,
                )}
                {c.state.pwdAnswer === 'SIM' ? (
                  <PwdTypesChecklist
                    idPrefix="cd-pwdType"
                    legend={t('partners.collaborators.detail.field.pwdTypes')}
                    options={pwdTypeOptions}
                    selected={c.state.pwdTypes}
                    disabled={!editing || lockedPersonal?.pwd === true}
                    error={isInvalid('pwd.types') ? t('partners.collaborators.pwd.error.types') : null}
                    onToggle={(value, checked) => {
                      const type = PWD_TYPES.find((v) => v === value)
                      if (type !== undefined)
                        c.setField('pwdTypes', togglePwdType(c.state.pwdTypes, type, checked))
                    }}
                    // O texto de "Outra" entra na MESMA linha das opções (P.O., 23/10).
                    trailing={
                      c.state.pwdTypes.includes(PWD_TYPE_OTHER)
                        ? txt(
                            'pwdOtherDescription',
                            t('partners.collaborators.detail.field.pwdOtherDescription'),
                            { highlight: true, errorKey: 'pwd.other', ...pwdLock },
                          )
                        : undefined
                    }
                  />
                ) : null}
              </div>
            </div>
          </section>

          {/* Bloco 4 — Informações Contratuais. */}
          <section className={sectionCard}>
            <div className={sectionHeader}>
              <span className={sectionIcon}>
                <FileTextIcon size={17} />
              </span>
              <h2 className={sectionH2}>{t('partners.collaborators.detail.section.contractual')}</h2>
            </div>
            <div className={sectionBody}>
              <div className={grid}>
                {sel('isOnLeave', t('partners.collaborators.detail.field.isOnLeave'), simNao)}
                {txt('leaveDuration', t('partners.collaborators.detail.field.leaveDuration'))}
                {sel('leaveRenewable', t('partners.collaborators.detail.field.leaveRenewable'), simNao)}
                {txt('leaveRenewalDuration', t('partners.collaborators.detail.field.leaveRenewalDuration'))}
              </div>
            </div>
          </section>

          {/* Fim — Biografia + Contato de emergência. */}
          <section className={sectionCard}>
            <div className={sectionHeader}>
              <span className={sectionIcon}>
                <UsersIcon size={17} />
              </span>
              <h2 className={sectionH2}>{t('partners.collaborators.detail.section.closing')}</h2>
            </div>
            <div className={sectionBody}>
              <div className={grid}>
                {txt('emergencyContactName', t('partners.collaborators.detail.field.emergencyContactName'))}
                {txt(
                  'emergencyContactTelephone',
                  t('partners.collaborators.detail.field.emergencyContactTelephone'),
                  { mask: 'phone' },
                )}
                <div className={colSpanFull}>
                  <div className={field}>
                    <label htmlFor="cd-biography" className={fieldLabel}>
                      {t('partners.collaborators.detail.field.biography')}
                    </label>
                    <textarea
                      id="cd-biography"
                      className={textarea}
                      value={c.state.biography}
                      disabled={!editing}
                      maxLength={500}
                      rows={3}
                      onChange={(e) => {
                        c.setField('biography', e.target.value)
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      ) : null}
    </>
  )
}
