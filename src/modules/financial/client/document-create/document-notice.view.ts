import { financialErrorTag } from '#modules/financial/client/data/helpers/financial-error-tag.ts'
import type {
  MissingField,
  WriteRejection,
} from '#modules/financial/client/data/model/document-write.model.ts'
import type { FinancialError } from '#modules/financial/client/data/repository/financial-error.ts'

/** O que a pessoa pode fazer a partir do aviso. */
export type NoticeAction =
  | Readonly<{ kind: 'reload'; tag: string }>
  | Readonly<{ kind: 'open-document'; documentId: string }>
  | Readonly<{ kind: 'back-to-list' }>

/** Aviso da tela. `message`, quando existe, é o texto do core-api e substitui o da `tag`. */
export type DocumentNotice = Readonly<{
  severity: 'error' | 'warning'
  tag: string
  message: string | null
  missingFields: readonly MissingField[]
  action: NoticeAction | null
}>

const notice = (tag: string, action: NoticeAction | null = null): DocumentNotice => ({
  severity: 'error',
  tag,
  message: null,
  missingFields: [],
  action,
})

const openDocument = (documentId: string | null): NoticeAction | null =>
  documentId === null ? null : { kind: 'open-document', documentId }

/**
 * Explica por que a gravação foi recusada e o que fazer.
 *
 * @param rejection - Motivo da recusa.
 * @param documentId - Documento aberto na tela, ou `null` em documento novo.
 * @returns O aviso.
 */
export const rejectionNotice = (rejection: WriteRejection, documentId: string | null): DocumentNotice => {
  switch (rejection.kind) {
    case 'duplicate':
      return notice('financial.write.duplicate', openDocument(rejection.existingDocumentId))
    case 'changed-by-other':
      return notice('financial.write.changedByOther', {
        kind: 'reload',
        tag: 'financial.write.action.loadCurrent',
      })
    case 'already-submitted':
      return notice('financial.write.alreadySubmitted', openDocument(documentId))
    case 'deleted':
      return notice('financial.write.deleted', { kind: 'back-to-list' })
    case 'incomplete':
      return { ...notice('financial.write.incomplete'), missingFields: rejection.missingFields }
    case 'debit-account-closed':
      return notice('financial.write.debitAccountClosed')
    case 'debit-account-not-found':
      return notice('financial.write.debitAccountNotFound')
    case 'failure':
      return { ...notice(financialErrorTag(rejection.error)), message: rejection.message }
    default: {
      const exhaustive: never = rejection
      return exhaustive
    }
  }
}

/**
 * Explica por que o documento não abriu.
 *
 * @param error - Falha ao carregar.
 * @returns O aviso.
 */
export const loadFailureNotice = (error: FinancialError): DocumentNotice =>
  error === 'not-found'
    ? notice('financial.write.missingDocument', { kind: 'back-to-list' })
    : notice(financialErrorTag(error), { kind: 'reload', tag: 'financial.write.action.retry' })

/**
 * Avisa que a nota do arquivo já foi lançada, sem impedir o rascunho.
 *
 * @param existingDocumentId - Documento já lançado.
 * @returns O aviso.
 */
export const duplicateFileNotice = (existingDocumentId: string): DocumentNotice => ({
  ...notice('financial.write.duplicateFile', openDocument(existingDocumentId)),
  severity: 'warning',
})

/** Avisa que o arquivo enviado só preenche os campos: o core-api aceita comprovante apenas ao criar. */
export const unattachedFileNotice = (): DocumentNotice => ({
  ...notice('financial.write.unattachedFile'),
  severity: 'warning',
})
