import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { DraftWriteInputSchema } from '#modules/financial/server/adapters/financial.io-schemas.ts'
import type { DocumentDetail } from '#modules/financial/server/domain/document.io.ts'
import type { WriteRejection } from '#modules/financial/server/domain/document-write.io.ts'

import { financialServer } from '../financial.composition.ts'

/** Retorno da gravação de um rascunho. */
export type DraftWriteFnResult =
  Readonly<{ ok: true; data: DocumentDetail }> | Readonly<{ ok: false; error: WriteRejection }>

/** Salva de novo um rascunho (`PUT /financial/documents/:id/draft`). Exige `fiscal-document:write`. */
export const updateDraftFn = createServerFn({ method: 'POST' })
  .validator(DraftWriteInputSchema)
  .handler(async ({ data }): Promise<DraftWriteFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: { kind: 'failure', error: access.error, message: null } }
    const { accessToken } = access.value
    const saved = await financialServer().updateDraft(data, accessToken)
    return isErr(saved) ? { ok: false, error: saved.error } : { ok: true, data: saved.value }
  })

/** Conclui um rascunho (`POST /financial/documents/:id/submit`). Exige `fiscal-document:write`. */
export const submitDraftFn = createServerFn({ method: 'POST' })
  .validator(DraftWriteInputSchema)
  .handler(async ({ data }): Promise<DraftWriteFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: { kind: 'failure', error: access.error, message: null } }
    const { accessToken } = access.value
    const submitted = await financialServer().submitDraft(data, accessToken)
    return isErr(submitted) ? { ok: false, error: submitted.error } : { ok: true, data: submitted.value }
  })
