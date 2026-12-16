import { useState, type ReactNode } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'

import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'

import { useUsersCreateBinding } from '../users-create.binding.ts'
import { useUserFormController, type UserFormValues } from '../components/user-form.controller.ts'
import { UserForm } from '../components/user-form.component.tsx'
import { ConfirmDialog } from '../components/confirm-dialog.component.tsx'
import { screen } from './users-create.css.ts'

const t = createTranslator(ptBR)

/**
 * Criação de usuário, com confirmação antes do envio. "Aprovador em Massa" desmarcado vai ausente: o
 * core-api exigiria `user:assign-role` em toda criação se recebesse `false`.
 */
export function UsersCreatePage(): ReactNode {
  const navigate = useNavigate()
  const router = useRouter()
  const { createCommand } = useUsersCreateBinding()
  const [pending, setPending] = useState<UserFormValues | null>(null)
  const controller = useUserFormController({
    refusedTelephone: createCommand.refusedTelephone,
    onSubmit: (values) => {
      setPending(values)
    },
  })

  return (
    <div className={screen}>
      <UserForm
        controller={controller}
        running={createCommand.running}
        errorTag={createCommand.errorTag}
        onCancel={() => void navigate({ to: '/usuarios' })}
        onBack={() => {
          router.history.back()
        }}
      />

      <ConfirmDialog
        open={pending !== null}
        title={t('users.create.confirm.title')}
        message={pending !== null ? t('users.create.confirm.message').replace('{name}', pending.name) : ''}
        confirmLabel={t('users.form.save')}
        cancelLabel={t('users.form.cancel')}
        running={createCommand.running}
        onConfirm={() => {
          if (pending !== null) {
            createCommand.execute({
              ...pending,
              massApprovalPermission: controller.state.massApprovalPermission ? true : undefined,
            })
          }
          setPending(null)
        }}
        onCancel={() => {
          setPending(null)
        }}
      />
    </div>
  )
}
