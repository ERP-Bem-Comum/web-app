import type { ReactNode } from 'react'

import type { PixKey } from '#shared/payment/pix-key.ts'
import type { RegistrationIssue } from '#modules/partners/client/domain/registration-issues.ts'
import { RegistrationIssueNotice } from '#modules/partners/client/shared/registration-issue-notice.component.tsx'
import { focusField } from '#modules/partners/client/shared/focus-field.ts'
import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import {
  useFinancierFormController,
  type FinancierFormValues,
} from '#modules/partners/client/financier-create/components/financier-form.controller.ts'
import { FinancierForm } from '#modules/partners/client/financier-create/components/financier-form.component.tsx'

const t = createTranslator(ptBR)

export type FinancierEditFormProps = Readonly<{
  initial: FinancierFormValues
  issues: readonly RegistrationIssue[]
  canWrite: boolean
  running: boolean
  errorTag: string | null
  /** Chave Pix que o servidor recusou no último envio. */
  refusedPixKey: PixKey | null
  onSubmit: (values: FinancierFormValues) => void
  onCancel: () => void
  onBack: () => void
}>

/**
 * Monta o formulário de edição já pré-preenchido. Isolado em um componente para que o
 * `useFinancierFormController` (que captura `initial` na montagem) só rode quando os dados chegaram.
 */
export function FinancierEditForm(props: FinancierEditFormProps): ReactNode {
  const controller = useFinancierFormController({
    initial: props.initial,
    refusedPixKey: props.refusedPixKey,
    onSubmit: props.onSubmit,
  })
  return (
    <FinancierForm
      controller={controller}
      notice={
        <RegistrationIssueNotice
          issues={props.issues}
          onFix={
            props.canWrite
              ? () => {
                  focusField('fin-pix-key')
                }
              : undefined
          }
        />
      }
      running={props.running}
      errorTag={props.errorTag}
      onCancel={props.onCancel}
      onBack={props.onBack}
      title={t('partners.financiers.edit.title')}
    />
  )
}
