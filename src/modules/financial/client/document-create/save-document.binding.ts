import { useMemo, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import type { WriteRejection } from '#modules/financial/client/data/model/document-write.model.ts'
import type { DocumentDetail } from '#modules/financial/client/data/model/document.model.ts'
import { financialRepository } from '#modules/financial/client/data/repository/financial.repository.instance.ts'

import type { DocumentFormFields } from './document-form.view.ts'
import type { DocumentMode } from './document-mode.view.ts'
import type { DocumentContent } from './document-payload.view.ts'
import { documentWriterFor, type DocumentWrite, type WriteResult } from './document-writer.mutation.ts'

/** Comandos de gravação da tela. `rejection` é a última recusa, até a próxima tentativa ou `dismiss`. */
export type DocumentSaveBinding = Readonly<{
  running: boolean
  rejection: WriteRejection | null
  canSubmit: (fields: DocumentFormFields) => boolean
  saveDraft: (content: DocumentContent, attachment: File | null) => void
  submit: (content: DocumentContent, attachment: File | null) => void
  dismiss: () => void
}>

const UNEXPECTED: WriteRejection = { kind: 'failure', error: 'server', message: null }

const CHANGED_BY_SAVING = [
  ['financial', 'documents', 'list'],
  ['financial', 'documents', 'detail'],
  ['financial', 'payable-titles'],
] as const

/**
 * Liga a gravação do documento ao React. No sucesso, atualiza a lista e volta para ela. Enquanto uma
 * gravação não termina, outra não começa.
 *
 * @param mode - Modo da tela.
 * @param saved - Documento reaberto, ou `null` em documento novo.
 * @returns Os comandos e o estado da gravação.
 */
export function useDocumentSave(mode: DocumentMode, saved: DocumentDetail | null): DocumentSaveBinding {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const inFlight = useRef(false)
  const writer = useMemo(() => documentWriterFor(mode, saved, financialRepository), [mode, saved])

  const mutation = useMutation({
    mutationKey: ['financial', 'documents', 'write'] as const,
    mutationFn: (write: () => Promise<WriteResult>) => write(),
    onSuccess: (result) => {
      if (!result.ok) {
        inFlight.current = false
        return
      }
      for (const queryKey of CHANGED_BY_SAVING) void queryClient.invalidateQueries({ queryKey })
      void navigate({ to: '/financeiro/contas-a-pagar' })
    },
    onError: () => {
      inFlight.current = false
    },
  })

  const start = (write: DocumentWrite | null, content: DocumentContent, attachment: File | null): void => {
    if (write === null || inFlight.current) return
    inFlight.current = true
    mutation.mutate(() => write(content, attachment))
  }

  const refused = mutation.data !== undefined && !mutation.data.ok ? mutation.data.error : null
  return {
    running: mutation.isPending,
    rejection: mutation.isError ? UNEXPECTED : refused,
    canSubmit: writer.canSubmit,
    saveDraft: (content, attachment) => {
      start(writer.saveDraft, content, attachment)
    },
    submit: (content, attachment) => {
      start(writer.submit, content, attachment)
    },
    dismiss: mutation.reset,
  }
}
