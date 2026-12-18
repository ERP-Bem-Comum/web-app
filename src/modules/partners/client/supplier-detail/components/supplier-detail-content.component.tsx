import type { ReactNode } from 'react'

import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { Badge, formatMask, unmask, type InputMask } from '#shared/ui/index.ts'
import { FileTextIcon, WalletIcon, ChevronDownIcon } from '#shared/ui/icons/index.ts'
import {
  PIX_KEY_TYPES,
  isPixKeyType,
  SERVICE_RATINGS,
  isServiceRating,
  type SupplierFormController,
  type SupplierFormState,
} from '#modules/partners/client/supplier-create/components/supplier-form.controller.ts'
import { PersonTypeSwitch } from '#modules/partners/client/supplier-create/components/person-type-switch.component.tsx'
import { BankSelect, isUnknownBank } from '#shared/ui/brand/bank-select.component.tsx'
import { BANK_LABELS, BANK_UNKNOWN_HINT } from '#modules/partners/client/shared/bank-select-labels.ts'
import { PixKeyInput } from '#modules/partners/client/shared/pix-key-input.component.tsx'
import type { ActivationStatus } from '#modules/partners/client/domain/supplier.types.ts'

import {
  sectionCard,
  sectionHeader,
  sectionIcon,
  sectionH2,
  sectionBody,
  grid,
  field,
  fieldLabel,
  control,
  input,
  select,
  chevron,
  controlError,
  fieldError,
} from '#shared/ui/brand/brand-form.css.ts'

const t = createTranslator(ptBR)

export type SupplierDetailContentProps = Readonly<{
  controller: SupplierFormController
  editing: boolean
  canViewSensitive: boolean
  /** Documento e tipo de pessoa são vitais: só editam com `supplier:edit-sensitive`. */
  documentLocked: boolean
  activation: ActivationStatus
  categories: readonly string[]
}>

/** Campo de seleção com a seta desenhada, porque a identidade visual remove a seta nativa. */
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
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
  children: ReactNode
}): ReactNode {
  return (
    <div className={control}>
      <select
        id={id}
        className={`${select} ${invalid ? controlError : ''}`}
        value={value}
        aria-label={ariaLabel}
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

/**
 * Dados do fornecedor, editáveis no modo de edição. Na pessoa física, Razão Social e Nome Fantasia somem
 * (decisão da P.O., 02/10).
 */
export function SupplierDetailContent(props: SupplierDetailContentProps): ReactNode {
  const { controller: c, editing } = props
  const isInvalid = (key: string): boolean => c.errors[key] === true
  const invalidMsg = (key: string): string | null => {
    if (c.errors[key] !== true) return null
    return key === 'pixKey.key' && c.pixKeyError !== null
      ? t(`partners.pixKey.refusal.${c.pixKeyError}`)
      : t('partners.suppliers.form.invalid')
  }
  const isPF = c.state.personType === 'PF'

  const txt = (
    key: keyof SupplierFormState,
    label: string,
    errKey: string,
    opts?: Readonly<{ type?: 'text' | 'email'; readOnly?: boolean; mask?: InputMask }>,
  ): ReactNode => {
    const disabled = !editing || (opts?.readOnly ?? false)
    const display = opts?.mask !== undefined ? formatMask(opts.mask, c.state[key]) : c.state[key]
    return (
      <div className={field}>
        <label htmlFor={`sd-${key}`} className={fieldLabel}>
          {label}
        </label>
        <input
          id={`sd-${key}`}
          type={opts?.type ?? 'text'}
          className={`${input} ${isInvalid(errKey) ? controlError : ''}`}
          value={display}
          disabled={disabled}
          inputMode={opts?.mask === 'agency' ? 'numeric' : undefined}
          onChange={(e) => {
            c.setField(key, opts?.mask !== undefined ? unmask(e.target.value, opts.mask) : e.target.value)
          }}
        />
        {invalidMsg(errKey) !== null ? <span className={fieldError}>{invalidMsg(errKey)}</span> : null}
      </div>
    )
  }

  return (
    <>
      <section className={sectionCard}>
        <div className={sectionHeader}>
          <span className={sectionIcon}>
            <FileTextIcon size={17} />
          </span>
          <h2 className={sectionH2}>{t('partners.suppliers.form.section.basic')}</h2>
        </div>
        <div className={sectionBody}>
          <div style={{ marginBottom: '0.75rem' }}>
            <Badge variant={props.activation === 'active' ? 'active' : 'terminated'} uppercase size="sm">
              {t(`partners.suppliers.status.${props.activation}`)}
            </Badge>
          </div>
          <PersonTypeSwitch
            value={c.state.personType}
            disabled={!editing}
            locked={props.documentLocked}
            onChange={c.setPersonType}
          />
          <div className={grid}>
            {txt(
              'name',
              isPF ? t('partners.suppliers.form.fullName') : t('partners.suppliers.form.name'),
              'name',
            )}
            {txt('email', t('partners.suppliers.form.email'), 'email', { type: 'email' })}
            {txt(
              'document',
              isPF ? t('partners.suppliers.form.cpf') : t('partners.suppliers.form.cnpj'),
              'document',
              {
                readOnly: props.documentLocked,
                mask: isPF ? 'cpf' : 'cnpj',
              },
            )}
            {isPF ? null : txt('corporateName', t('partners.suppliers.form.corporateName'), 'corporateName')}
            {isPF ? null : txt('fantasyName', t('partners.suppliers.form.fantasyName'), 'fantasyName')}
            <div className={field}>
              <label htmlFor="sd-serviceCategory" className={fieldLabel}>
                {t('partners.suppliers.form.category')}
              </label>
              <SelectControl
                id="sd-serviceCategory"
                value={c.state.serviceCategory}
                invalid={isInvalid('serviceCategory')}
                disabled={!editing}
                onChange={(e) => {
                  c.setField('serviceCategory', e.target.value)
                }}
              >
                <option value="">{t('partners.suppliers.form.select')}</option>
                {props.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </SelectControl>
              {invalidMsg('serviceCategory') !== null ? (
                <span className={fieldError}>{invalidMsg('serviceCategory')}</span>
              ) : null}
            </div>
            <div className={field}>
              <label htmlFor="sd-serviceRating" className={fieldLabel}>
                {t('partners.suppliers.form.serviceRating')}
              </label>
              <SelectControl
                id="sd-serviceRating"
                value={c.state.serviceRating}
                ariaLabel={t('partners.suppliers.form.serviceRating')}
                disabled={!editing}
                onChange={(e) => {
                  c.setField('serviceRating', isServiceRating(e.target.value) ? e.target.value : '')
                }}
              >
                <option value="">{t('partners.suppliers.rating.none')}</option>
                {SERVICE_RATINGS.map((r) => (
                  <option key={r} value={r}>
                    {t(`partners.suppliers.rating.${r}`)}
                  </option>
                ))}
              </SelectControl>
            </div>
            {txt('ratingComment', t('partners.suppliers.form.ratingComment'), 'ratingComment')}
          </div>
        </div>
      </section>

      {props.canViewSensitive ? (
        <section className={sectionCard}>
          <div className={sectionHeader}>
            <span className={sectionIcon}>
              <WalletIcon size={17} />
            </span>
            <h2 className={sectionH2}>{t('partners.suppliers.form.section.payment')}</h2>
          </div>
          <div className={sectionBody}>
            <div className={grid}>
              <div className={field}>
                <label htmlFor="sd-bank" className={fieldLabel}>
                  {t('partners.suppliers.form.bank')}
                </label>
                <BankSelect
                  id="sd-bank"
                  value={c.state.bank}
                  labels={BANK_LABELS}
                  invalid={isInvalid('bankAccount.bank')}
                  disabled={!editing}
                  ariaLabel={t('partners.suppliers.form.bank')}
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
              {txt('agency', t('partners.suppliers.form.agency'), 'bankAccount.agency', { mask: 'agency' })}
              {txt('accountNumber', t('partners.suppliers.form.accountNumber'), 'bankAccount.accountNumber')}
              {txt('checkDigit', t('partners.suppliers.form.checkDigit'), 'bankAccount.checkDigit')}
              <div className={field}>
                <label htmlFor="sd-pixKeyType" className={fieldLabel}>
                  {t('partners.suppliers.form.pixType')}
                </label>
                <SelectControl
                  id="sd-pixKeyType"
                  value={c.state.pixKeyType}
                  invalid={isInvalid('pixKey.keyType')}
                  ariaLabel={t('partners.suppliers.form.pixType')}
                  disabled={!editing}
                  onChange={(e) => {
                    if (isPixKeyType(e.target.value)) {
                      c.setField('pixKeyType', e.target.value)
                      c.setField('pixKey', '')
                    }
                  }}
                >
                  {PIX_KEY_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {t(`partners.suppliers.pix.${pt}`)}
                    </option>
                  ))}
                </SelectControl>
                {invalidMsg('pixKey.keyType') !== null ? (
                  <span className={fieldError}>{invalidMsg('pixKey.keyType')}</span>
                ) : null}
              </div>
              <div className={field}>
                <label htmlFor="sd-pixKey" className={fieldLabel}>
                  {t('partners.suppliers.form.pixKey')}
                </label>
                <PixKeyInput
                  id="sd-pixKey"
                  keyType={c.state.pixKeyType}
                  value={c.state.pixKey}
                  invalid={isInvalid('pixKey.key')}
                  disabled={!editing}
                  onChange={(key) => {
                    c.setField('pixKey', key)
                  }}
                />
                {invalidMsg('pixKey.key') !== null ? (
                  <span className={fieldError}>{invalidMsg('pixKey.key')}</span>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </>
  )
}
