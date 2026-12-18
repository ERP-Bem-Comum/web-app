import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { CancelInputSchema } from '#modules/financial/server/adapters/financial.io-schemas.ts'
import type { WriteRejection } from '#modules/financial/server/domain/document-write.io.ts'

import { financialServer } from '../financial.composition.ts'

/** Retorno da exclusão. */
export type CancelDocumentFnResult = Readonly<{ ok: true }> | Readonly<{ ok: false; error: WriteRejection }>

/**
 * Exclui de vez um rascunho ou um documento Aberto, com os títulos dele
 * (`DELETE /financial/documents/:id`). Exige `fiscal-document:cancel`.
 */
export const cancelDocumentFn = createServerFn({ method: 'POST' })
  .validator(CancelInputSchema)
  .handler(async ({ data }): Promise<CancelDocumentFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: { kind: 'failure', error: access.error, message: null } }
    const { accessToken } = access.value
    const cancelled = await financialServer().cancelDocument(data, accessToken)
    return isErr(cancelled) ? { ok: false, error: cancelled.error } : { ok: true }
  })
