import type { ReactNode } from 'react'

import type { PixKey } from '#shared/payment/pix-key.ts'
import type { RegistrationIssue } from '#modules/partners/client/domain/registration-issues.ts'
import { RegistrationIssueNotice } from '#modules/partners/client/shared/registration-issue-notice.component.tsx'
import { focusField } from '#modules/partners/client/shared/focus-field.ts'
import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import {
  useActFormController,
  type ActFormValues,
} from '#modules/partners/client/act-create/components/act-form.controller.ts'
import { ActForm } from '#modules/partners/client/act-create/components/act-form.component.tsx'

const t = createTranslator(ptBR)

export type ActEditFormProps = Readonly<{
  initial: ActFormValues
  issues: readonly RegistrationIssue[]
  canWrite: boolean
  running: boolean
  errorTag: string | null
  /** Chave Pix que o servidor recusou no último envio. */
  refusedPixKey: PixKey | null
  onSubmit: (values: ActFormValues) => void
  onCancel: () => void
  onBack: () => void
}>

/**
 * Monta o formulário de edição já pré-preenchido. Isolado para que o `useActFormController` (que
 * captura `initial` na montagem) só rode quando os dados chegaram.
 */
export function ActEditForm(props: ActEditFormProps): ReactNode {
  const controller = useActFormController({
    initial: props.initial,
    refusedPixKey: props.refusedPixKey,
    onSubmit: props.onSubmit,
  })
  return (
    <ActForm
      controller={controller}
      notice={
        <RegistrationIssueNotice
          issues={controller.state.hasFinancialTransfer ? props.issues : []}
          onFix={
            props.canWrite
              ? () => {
                  focusField('act-pix-key')
                }
              : undefined
          }
        />
      }
      running={props.running}
      errorTag={props.errorTag}
      onCancel={props.onCancel}
      onBack={props.onBack}
      title={t('partners.acts.edit.title')}
    />
  )
}
