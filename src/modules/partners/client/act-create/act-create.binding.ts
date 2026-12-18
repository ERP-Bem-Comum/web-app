/**
 * Binding da criação de ACT — ADAPTER React. `useMutation` → Command. Invalida a lista e navega à
 * listagem no sucesso. RBAC: collaborator:write.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'

import { useCurrentUser, safeRedirect } from '#modules/auth/public-api/index.ts'
import type { PixKey } from '#shared/payment/pix-key.ts'
import { isOk } from '#shared/primitives/result.ts'
import { can, grantedPermissions } from '#modules/partners/client/data/helpers/can.ts'
import { refusedPixKey } from '#modules/partners/client/data/helpers/pix-key-refusal.ts'
import type { ActWriteInput } from '#modules/partners/client/data/model/act.model.ts'

import { actCreateViewModel } from './act-create.view-model.ts'

export type ActCreateCommand = Readonly<{
  running: boolean
  errorTag: string | null
  /** Chave Pix que o servidor recusou no último envio. */
  refusedPixKey: PixKey | null
  execute: (input: ActWriteInput) => void
}>

export type ActCreateBinding = Readonly<{
  createCommand: ActCreateCommand
  canWrite: boolean
}>

export function useActCreateBinding(): ActCreateBinding {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const search = useSearch({ strict: false })
  const current = useCurrentUser()
  const granted = grantedPermissions(current.user?.permissions)
  const mutation = useMutation({
    ...actCreateViewModel.mutation,
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['acts'] })
      if (isOk(res))
        void navigate({
          to: safeRedirect(
            typeof search.returnTo === 'string' ? search.returnTo : undefined,
            '/parceiros/atos',
          ),
        })
    },
  })

  const data = mutation.data
  const errorTag = mutation.isPending
    ? null
    : data !== undefined && !isOk(data)
      ? actCreateViewModel.toErrorTag(data.error)
      : mutation.isError
        ? actCreateViewModel.unexpectedErrorTag
        : null

  return {
    createCommand: {
      running: mutation.isPending,
      errorTag,
      refusedPixKey: refusedPixKey(mutation, mutation.variables?.pixKey),
      execute: (input) => {
        mutation.mutate(input)
      },
    },
    canWrite: can(granted, 'collaborator:write'),
  }
}
