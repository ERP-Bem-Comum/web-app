/**
 * Server function: reativar Financiador (idempotente). Fronteira RPC.
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { financierServer } from '../../financier.composition.ts'
import { ReactivateFinancierInputSchema } from '#modules/partners/server/adapters/financier.io-schemas.ts'
import type { FinancierDetail } from '#modules/partners/server/domain/financier/financier.io.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'

export type ReactivateFinancierFnResult =
  Readonly<{ ok: true; data: FinancierDetail }> | Readonly<{ ok: false; error: PartnersError }>

export const reactivateFinancierFn = createServerFn({ method: 'POST' })
  .validator(ReactivateFinancierInputSchema)
  .handler(async ({ data }): Promise<ReactivateFinancierFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await financierServer().reactivateFinancier(data.id, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
