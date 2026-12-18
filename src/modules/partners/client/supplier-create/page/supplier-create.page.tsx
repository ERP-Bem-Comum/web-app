import { useState, type ReactNode } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'

import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'

import { useSupplierCreateBinding } from '../supplier-create.binding.ts'
import { useSupplierFormController, type SupplierFormValues } from '../components/supplier-form.controller.ts'
import { SupplierForm } from '../components/supplier-form.component.tsx'
import { PartnersConfirmDialog } from '#modules/partners/client/shared/partners-confirm-dialog.component.tsx'
import { screen } from './supplier-create.css.ts'

const t = createTranslator(ptBR)

/**
 * Cadastro de fornecedor. O core-api exige conta ou chave Pix e aceita os dois de quem tem
 * `supplier:write`; `supplier:edit-sensitive` só protege o documento, e só na edição.
 */
export function SupplierCreatePage(): ReactNode {
  const navigate = useNavigate()
  const router = useRouter()
  const { createCommand, canWrite, categories } = useSupplierCreateBinding()
  const [pending, setPending] = useState<SupplierFormValues | null>(null)
  const controller = useSupplierFormController({
    refusedPixKey: createCommand.refusedPixKey,
    onSubmit: (values) => {
      setPending(values)
    },
  })

  return (
    <div className={screen}>
      <SupplierForm
        controller={controller}
        categories={categories}
        canEditSensitive={canWrite}
        running={createCommand.running}
        errorTag={createCommand.errorTag}
        onCancel={() => void navigate({ to: '/parceiros/fornecedores' })}
        onBack={() => {
          router.history.back()
        }}
      />

      <PartnersConfirmDialog
        open={pending !== null}
        title={t('partners.confirm.create.title')}
        message={t('partners.confirm.create.message')}
        confirmLabel={t('partners.confirm.confirm')}
        cancelLabel={t('partners.confirm.cancel')}
        running={createCommand.running}
        onConfirm={() => {
          if (pending !== null) createCommand.execute(pending)
          setPending(null)
        }}
        onCancel={() => {
          setPending(null)
        }}
      />
    </div>
  )
}
