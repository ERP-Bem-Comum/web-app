import type { ReactNode } from 'react'

import { createTranslator } from '#shared/i18n/index.ts'
import { BankSelect, isUnknownBank } from '#shared/ui/brand/bank-select.component.tsx'
import { BANK_LABELS, BANK_UNKNOWN_HINT } from '#modules/partners/client/shared/bank-select-labels.ts'
import { PixKeyInput } from '#modules/partners/client/shared/pix-key-input.component.tsx'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { Badge, formatMask, inputModeFor, unmask, type InputMask } from '#shared/ui/index.ts'
import { FileTextIcon, WalletIcon, ChevronDownIcon } from '#shared/ui/icons/index.ts'
import {
  type FinancierFormController,
  type FinancierFormState,
  PIX_KEY_TYPES,
  isPixKeyType,
} from '#modules/partners/client/financier-create/components/financier-form.controller.ts'
import type { ActivationStatus } from '#modules/partners/client/domain/financier.types.ts'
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
  select,
  chevron,
  input,
  controlError,
  fieldError,
} from '#shared/ui/brand/brand-form.css.ts'

const t = createTranslator(ptBR)

export type FinancierDetailContentProps = Readonly<{
  controller: FinancierFormController
  editing: boolean
  activation: ActivationStatus
}>

/** Campo de seleção com a seta desenhada, porque a identidade visual remove a seta nativa. */
function SelectControl({
  id,
  value,
  ariaLabel,
  disabled,
  onChange,
  children,
}: {
  id: string
  value: string
  ariaLabel?: string
  disabled: boolean
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void
  children: ReactNode
}): ReactNode {
  return (
    <div className={control}>
      <select
        id={id}
        className={select}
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

export function FinancierDetailContent(props: FinancierDetailContentProps): ReactNode {
  const { controller: c, editing } = props
  const isInvalid = (key: string): boolean => c.errors[key] === true
  const invalidMsg = (key: string): string | null => {
    if (c.errors[key] !== true) return null
    return key === 'pixKey.key' && c.pixKeyError !== null
      ? t(`partners.pixKey.refusal.${c.pixKeyError}`)
      : t('partners.financiers.form.invalid')
  }

  const txt = (key: keyof FinancierFormState, label: string, mask?: InputMask): ReactNode => {
    const display = mask !== undefined ? formatMask(mask, c.state[key]) : c.state[key]
    return (
      <div className={field}>
        <label htmlFor={`fd-${key}`} className={fieldLabel}>
          {label}
        </label>
        <input
          id={`fd-${key}`}
          className={`${input} ${isInvalid(key) ? controlError : ''}`}
          value={display}
          disabled={!editing}
          inputMode={mask !== undefined ? inputModeFor(mask) : undefined}
          onChange={(e) => {
            c.setField(key, mask !== undefined ? unmask(e.target.value, mask) : e.target.value)
          }}
        />
        {invalidMsg(key) !== null ? <span className={fieldError}>{invalidMsg(key)}</span> : null}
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
          <h2 className={sectionH2}>{t('partners.financiers.form.section.basic')}</h2>
        </div>
        <div className={sectionBody}>
          <div style={{ marginBottom: '0.75rem' }}>
            <Badge variant={props.activation === 'active' ? 'active' : 'terminated'} uppercase size="sm">
              {t(`partners.financiers.status.${props.activation}`)}
            </Badge>
          </div>
          <div className={grid}>
            {txt('name', t('partners.financiers.form.name'))}
            {txt('corporateName', t('partners.financiers.form.corporateName'))}
            {txt('legalRepresentative', t('partners.financiers.form.legalRepresentative'))}
            {txt('cnpj', t('partners.financiers.form.cnpj'), 'cnpj')}
            {txt('telephone', t('partners.financiers.form.telephone'), 'phone')}
            {txt('address', t('partners.financiers.form.address'))}
          </div>
        </div>
      </section>

      <section className={sectionCard}>
        <div className={sectionHeader}>
          <span className={sectionIcon}>
            <WalletIcon size={17} />
          </span>
          <h2 className={sectionH2}>{t('partners.financiers.form.section.bank')}</h2>
        </div>
        <div className={sectionBody}>
          <div className={grid}>
            <div className={field}>
              <label htmlFor="fd-bank" className={fieldLabel}>
                {t('partners.financiers.form.bank')}
              </label>
              <BankSelect
                id="fd-bank"
                value={c.state.bank}
                labels={BANK_LABELS}
                invalid={isInvalid('bank')}
                disabled={!editing}
                ariaLabel={t('partners.financiers.form.bank')}
                onChange={(code) => {
                  c.setField('bank', code)
                }}
              />
              {invalidMsg('bank') !== null ? (
                <span className={fieldError}>{invalidMsg('bank')}</span>
              ) : isUnknownBank(c.state.bank) ? (
                <span className={fieldError}>{BANK_UNKNOWN_HINT}</span>
              ) : null}
            </div>
            {txt('agency', t('partners.financiers.form.agency'), 'agency')}
            {txt('accountNumber', t('partners.financiers.form.accountNumber'))}
            {txt('checkDigit', t('partners.financiers.form.checkDigit'))}
            <div className={field}>
              <label htmlFor="fd-pixKeyType" className={fieldLabel}>
                {t('partners.financiers.form.pixKeyType')}
              </label>
              <SelectControl
                id="fd-pixKeyType"
                value={c.state.pixKeyType}
                ariaLabel={t('partners.financiers.form.pixKeyType')}
                disabled={!editing}
                onChange={(e) => {
                  if (isPixKeyType(e.target.value)) {
                    c.setField('pixKeyType', e.target.value)
                    c.setField('pixKey', '')
                  }
                }}
              >
                {PIX_KEY_TYPES.map((k) => (
                  <option key={k} value={k}>
                    {t(`partners.financiers.pix.${k}`)}
                  </option>
                ))}
              </SelectControl>
            </div>
            <div className={field}>
              <label htmlFor="fd-pixKey" className={fieldLabel}>
                {t('partners.financiers.form.pixKey')}
              </label>
              <PixKeyInput
                id="fd-pixKey"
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
    </>
  )
}
