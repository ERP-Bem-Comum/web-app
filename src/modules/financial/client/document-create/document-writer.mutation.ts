import { err, ok, type Result } from '#shared/primitives/result.ts'
import { fileToSourceFileInput } from '#modules/financial/client/data/file-base64.ts'
import type { WriteRejection } from '#modules/financial/client/data/model/document-write.model.ts'
import type {
  AdjustDocumentInput,
  CreateDocumentInput,
  DocumentDetail,
} from '#modules/financial/client/data/model/document.model.ts'
import type { FinancialRepository } from '#modules/financial/client/data/repository/financial.repository.ts'

import {
  buildAdjustInput,
  buildApprovedAdjustInput,
  canSubmit,
  type DocumentFormFields,
} from './document-form.view.ts'
import type { DocumentMode } from './document-mode.view.ts'
import { draftFormOf, type DocumentContent } from './document-payload.view.ts'

/** Resultado de uma gravação. */
export type WriteResult = Result<DocumentDetail, WriteRejection>

/** Grava o que está na tela. `attachment` é o arquivo enviado agora, se houver. */
export type DocumentWrite = (content: DocumentContent, attachment: File | null) => Promise<WriteResult>

/** Como a tela grava em cada modo. Ação `null` não é oferecida. */
export type DocumentWriter = Readonly<{
  saveDraft: DocumentWrite | null
  submit: DocumentWrite | null
  canSubmit: (fields: DocumentFormFields) => boolean
}>

type WritePort = Pick<FinancialRepository, 'create' | 'updateDraft' | 'submitDraft' | 'adjust'>

const READ_ONLY: DocumentWriter = { saveDraft: null, submit: null, canSubmit: () => false }

const newDocumentWriter = (port: WritePort): DocumentWriter => {
  const create = async (input: CreateDocumentInput, attachment: File | null): Promise<WriteResult> => {
    const sourceFile = attachment === null ? null : await fileToSourceFileInput(attachment)
    return port.create(sourceFile === null ? input : { ...input, sourceFile })
  }
  return {
    saveDraft: (content, attachment) => create({ ...draftFormOf(content), asDraft: true }, attachment),
    submit: (content, attachment) => create(draftFormOf(content), attachment),
    canSubmit,
  }
}

/** O comprovante do rascunho continua no servidor, então não é enviado de novo. */
const draftWriter = (port: WritePort, saved: DocumentDetail): DocumentWriter => {
  const opened = { id: saved.id, version: saved.version }
  return {
    saveDraft: (content) => port.updateDraft({ ...opened, form: draftFormOf(content) }),
    submit: (content) => port.submitDraft({ ...opened, form: draftFormOf(content) }),
    canSubmit,
  }
}

const adjustmentWriter = (
  port: WritePort,
  saved: DocumentDetail,
  build: (fields: DocumentFormFields, saved: DocumentDetail) => AdjustDocumentInput | null,
): DocumentWriter => ({
  saveDraft: null,
  submit: async ({ fields }) => {
    const input = build(fields, saved)
    if (input === null) return err({ kind: 'failure', error: 'validation', message: null })
    const adjusted = await port.adjust(input)
    return adjusted.ok ? ok(adjusted.value) : err({ kind: 'failure', ...adjusted.error })
  },
  canSubmit: (fields) => build(fields, saved) !== null,
})

/**
 * Escolhe como gravar conforme o modo da tela.
 *
 * @param mode - Modo da tela.
 * @param saved - Documento reaberto, ou `null` em documento novo.
 * @param port - Operações de gravação do repositório.
 * @returns A estratégia de gravação.
 */
export const documentWriterFor = (
  mode: DocumentMode,
  saved: DocumentDetail | null,
  port: WritePort,
): DocumentWriter => {
  if (mode === 'create') return newDocumentWriter(port)
  if (saved === null) return READ_ONLY
  switch (mode) {
    case 'draft':
      return draftWriter(port, saved)
    case 'edit':
      return adjustmentWriter(port, saved, buildAdjustInput)
    case 'approved':
      return adjustmentWriter(port, saved, buildApprovedAdjustInput)
    case 'view':
      return READ_ONLY
    default: {
      const exhaustive: never = mode
      return exhaustive
    }
  }
}
