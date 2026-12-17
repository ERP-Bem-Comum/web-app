import { financialErrorTag } from '#modules/financial/client/data/helpers/financial-error-tag.ts'
import type { WriteRejection } from '#modules/financial/client/data/model/document-write.model.ts'
import type { Result } from '#shared/primitives/result.ts'

import { DASH, type StatusTarget } from './contas-a-pagar.view-model.ts'

/**
 * Documento que não foi excluído. `message`, quando existe, é o texto do core-api e substitui o da `tag`.
 * `documentNumber` é `null` em rascunho sem número.
 */
export type DeleteFailure = Readonly<{
  id: string
  documentNumber: string | null
  message: string | null
  tag: string
}>

/** Resultado da exclusão de cada documento, na ordem da seleção. */
export type DeleteResults = readonly Result<void, WriteRejection>[]

const reasonOf = (rejection: WriteRejection): Pick<DeleteFailure, 'message' | 'tag'> => {
  switch (rejection.kind) {
    case 'changed-by-other':
      return { message: null, tag: 'financial.list.delete.rejected.changedByOther' }
    case 'already-submitted':
      return { message: null, tag: 'financial.list.delete.rejected.alreadySubmitted' }
    case 'deleted':
      return { message: null, tag: 'financial.list.delete.rejected.deleted' }
    case 'failure':
      return { message: rejection.message, tag: financialErrorTag(rejection.error) }
    case 'duplicate':
    case 'incomplete':
    case 'debit-account-closed':
    case 'debit-account-not-found':
      return { message: null, tag: financialErrorTag('conflict') }
    default: {
      const exhaustive: never = rejection
      return exhaustive
    }
  }
}

/**
 * Reúne os documentos que não foram excluídos e o motivo de cada um.
 *
 * @param targets - Documentos pedidos.
 * @param results - Resultado de cada um, na mesma ordem.
 * @returns Uma entrada por documento recusado.
 */
export const deleteFailures = (
  targets: readonly StatusTarget[],
  results: DeleteResults,
): readonly DeleteFailure[] =>
  targets.flatMap((target, index) => {
    const result = results[index]
    if (result === undefined || result.ok) return []
    return [
      {
        id: target.id,
        documentNumber: target.documentNumber === DASH ? null : target.documentNumber,
        ...reasonOf(result.error),
      },
    ]
  })
