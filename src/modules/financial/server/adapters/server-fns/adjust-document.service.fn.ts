/**
 * Server function: ajustar documento (PATCH /api/v2/financial/documents/:id). Fronteira RPC (§III). Só em
 * Aberto; regenera os títulos filhos. RBAC `fiscal-document:write`. (UI desce na onda 2.)
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { financialServer } from '../financial.composition.ts'
import { AdjustDocumentInputSchema } from '#modules/financial/server/adapters/financial.io-schemas.ts'
import type { DocumentDetail } from '#modules/financial/server/domain/document.io.ts'
import type { FinancialError } from '#modules/financial/server/domain/errors/financial.errors.ts'

export type AdjustDocumentFnResult =
  | Readonly<{ ok: true; data: DocumentDetail }>
  // A MENSAGEM PT-BR do core-api viaja junto: as recusas da edição do Aprovado (core-api#1057) chegam
  // todas como 409 → `conflict`, e sem o texto a tela não diz qual regra barrou.
  | Readonly<{ ok: false; error: FinancialError; message: string | null }>

export const adjustDocumentFn = createServerFn({ method: 'POST' })
  .validator(AdjustDocumentInputSchema)
  .handler(async ({ data }): Promise<AdjustDocumentFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error, message: null }
    const { accessToken } = access.value

    const r = await financialServer().adjustDocument(data, accessToken)
    if (isErr(r)) return { ok: false, error: r.error.error, message: r.error.message }
    return { ok: true, data: r.value }
  })
