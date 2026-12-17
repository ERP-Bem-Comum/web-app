import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { DocumentIdentitySchema } from '#modules/financial/server/adapters/financial.io-schemas.ts'
import type { DuplicateNotice } from '#modules/financial/server/domain/document-write.io.ts'
import type { FinancialError } from '#modules/financial/server/domain/errors/financial.errors.ts'

import { financialServer } from '../financial.composition.ts'

/** Retorno da conferência: o documento já lançado, ou `null` quando a nota é nova. */
export type FindDuplicateDocumentFnResult =
  Readonly<{ ok: true; data: DuplicateNotice | null }> | Readonly<{ ok: false; error: FinancialError }>

/**
 * Procura um documento já lançado com a mesma identidade (`GET /financial/documents/duplicate-check`).
 * Exige `fiscal-document:read`.
 */
export const findDuplicateDocumentFn = createServerFn({ method: 'GET' })
  .validator(DocumentIdentitySchema)
  .handler(async ({ data }): Promise<FindDuplicateDocumentFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value
    const found = await financialServer().findDuplicate(data, accessToken)
    return isErr(found) ? { ok: false, error: found.error } : { ok: true, data: found.value }
  })
