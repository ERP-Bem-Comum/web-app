import type { ReactNode } from 'react'

import type { PixKey } from '#shared/payment/pix-key.ts'
import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import {
  useSupplierFormController,
  type SupplierFormValues,
} from '#modules/partners/client/supplier-create/components/supplier-form.controller.ts'
import { SupplierForm } from '#modules/partners/client/supplier-create/components/supplier-form.component.tsx'

const t = createTranslator(ptBR)

export type SupplierEditFormProps = Readonly<{
  initial: SupplierFormValues
  categories: readonly string[]
  canEditSensitive: boolean
  documentLocked: boolean
  running: boolean
  errorTag: string | null
  /** Chave Pix que o servidor recusou no último envio. */
  refusedPixKey: PixKey | null
  onSubmit: (values: SupplierFormValues) => void
  onCancel: () => void
  onBack: () => void
}>

/**
 * Monta o formulário de edição já pré-preenchido. Isolado em um componente para que o
 * `useSupplierFormController` (que captura `initial` na montagem) só rode quando os dados chegaram.
 */
export function SupplierEditForm(props: SupplierEditFormProps): ReactNode {
  const controller = useSupplierFormController({
    initial: props.initial,
    refusedPixKey: props.refusedPixKey,
    onSubmit: props.onSubmit,
  })
  return (
    <SupplierForm
      controller={controller}
      categories={props.categories}
      canEditSensitive={props.canEditSensitive}
      documentLocked={props.documentLocked}
      running={props.running}
      errorTag={props.errorTag}
      onCancel={props.onCancel}
      onBack={props.onBack}
      title={t('partners.suppliers.edit.title')}
    />
  )
}
