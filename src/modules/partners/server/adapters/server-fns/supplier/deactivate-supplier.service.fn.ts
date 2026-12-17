/**
 * Server function: desativar Fornecedor (idempotente, SEM motivo). Fronteira RPC.
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { supplierServer } from '../../supplier.composition.ts'
import { DeactivateSupplierInputSchema } from '#modules/partners/server/adapters/supplier.io-schemas.ts'
import type { SupplierDetail } from '#modules/partners/server/domain/supplier/supplier.io.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'

export type DeactivateSupplierFnResult =
  Readonly<{ ok: true; data: SupplierDetail }> | Readonly<{ ok: false; error: PartnersError }>

export const deactivateSupplierFn = createServerFn({ method: 'POST' })
  .validator(DeactivateSupplierInputSchema)
  .handler(async ({ data }): Promise<DeactivateSupplierFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await supplierServer().deactivateSupplier(data.id, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
