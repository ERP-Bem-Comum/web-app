/**
 * Server function: reativar Fornecedor (idempotente). Fronteira RPC.
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { supplierServer } from '../../supplier.composition.ts'
import { ReactivateSupplierInputSchema } from '#modules/partners/server/adapters/supplier.io-schemas.ts'
import type { SupplierDetail } from '#modules/partners/server/domain/supplier/supplier.io.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'

export type ReactivateSupplierFnResult =
  Readonly<{ ok: true; data: SupplierDetail }> | Readonly<{ ok: false; error: PartnersError }>

export const reactivateSupplierFn = createServerFn({ method: 'POST' })
  .validator(ReactivateSupplierInputSchema)
  .handler(async ({ data }): Promise<ReactivateSupplierFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await supplierServer().reactivateSupplier(data.id, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
