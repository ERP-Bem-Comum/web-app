/**
 * Server function: detalhe de um Financiador por id. Fronteira RPC.
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { financierServer } from '../../financier.composition.ts'
import { GetFinancierInputSchema } from '#modules/partners/server/adapters/financier.io-schemas.ts'
import type { FinancierDetail } from '#modules/partners/server/domain/financier/financier.io.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'

export type GetFinancierFnResult =
  Readonly<{ ok: true; data: FinancierDetail }> | Readonly<{ ok: false; error: PartnersError }>

export const getFinancierFn = createServerFn({ method: 'GET' })
  .validator(GetFinancierInputSchema)
  .handler(async ({ data }): Promise<GetFinancierFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await financierServer().getFinancier(data.id, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
