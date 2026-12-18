import { useMutation, useQueryClient } from '@tanstack/react-query'

import { financialRepository } from '#modules/financial/client/data/repository/financial.repository.instance.ts'

import { deleteFailures, type DeleteFailure, type DeleteResults } from './bulk-delete.view-model.ts'
import type { StatusTarget } from './contas-a-pagar.view-model.ts'

/** Comando de excluir os documentos selecionados. `failures` são os recusados na última exclusão. */
export type BulkDeleteBinding = Readonly<{
  remove: (targets: readonly StatusTarget[]) => void
  running: boolean
  failed: boolean
  failures: readonly DeleteFailure[]
}>

const CHANGED_BY_DELETING = [
  ['financial', 'documents', 'list'],
  ['financial', 'documents', 'detail'],
  ['financial', 'payable-titles'],
] as const

/**
 * Exclui de vez rascunhos e documentos Abertos, cada um com a versão que estava na lista. A recusa de um
 * não impede os outros.
 *
 * @param onFinished - Chamado ao terminar, com ou sem recusa.
 * @returns O comando e o estado da exclusão.
 */
export function useBulkDelete(
  onFinished: (outcome: Readonly<{ allDeleted: boolean }>) => void,
): BulkDeleteBinding {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationKey: ['financial', 'documents', 'bulk-delete'] as const,
    mutationFn: (targets: readonly StatusTarget[]): Promise<DeleteResults> =>
      Promise.all(targets.map(({ id, version }) => financialRepository.cancel({ id, version }))),
    onSuccess: (results) => {
      for (const queryKey of CHANGED_BY_DELETING) void queryClient.invalidateQueries({ queryKey })
      onFinished({ allDeleted: results.every((result) => result.ok) })
    },
    onError: () => {
      onFinished({ allDeleted: false })
    },
  })

  const failures = mutation.data === undefined ? [] : deleteFailures(mutation.variables, mutation.data)

  return {
    remove: (targets) => {
      if (targets.length > 0) mutation.mutate(targets)
    },
    running: mutation.isPending,
    failed: mutation.isError || failures.length > 0,
    failures,
  }
}
