import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { CreateDocumentInputSchema } from '#modules/financial/server/adapters/financial.io-schemas.ts'
import type { DocumentDetail } from '#modules/financial/server/domain/document.io.ts'
import type { WriteRejection } from '#modules/financial/server/domain/document-write.io.ts'

import { financialServer } from '../financial.composition.ts'

/** Retorno do lançamento. */
export type CreateDocumentFnResult =
  Readonly<{ ok: true; data: DocumentDetail }> | Readonly<{ ok: false; error: WriteRejection }>

/**
 * Lança um documento ou cria um rascunho (`POST /financial/documents`). No lançamento, o core-api gera um
 * título pelo líquido e um por retenção. Exige `fiscal-document:write`.
 */
export const createDocumentFn = createServerFn({ method: 'POST' })
  .validator(CreateDocumentInputSchema)
  .handler(async ({ data }): Promise<CreateDocumentFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: { kind: 'failure', error: access.error, message: null } }
    const { accessToken } = access.value
    const created = await financialServer().createDocument(data, accessToken)
    return isErr(created) ? { ok: false, error: created.error } : { ok: true, data: created.value }
  })
