/**
 * Server function: listar Fornecedores. Fronteira RPC (Princ. I).
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { supplierServer } from '../../supplier.composition.ts'
import { ListSuppliersInputSchema } from '#modules/partners/server/adapters/supplier.io-schemas.ts'
import type { SupplierListResponse } from '#modules/partners/server/domain/supplier/supplier.io.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'

export type ListSuppliersFnResult =
  Readonly<{ ok: true; data: SupplierListResponse }> | Readonly<{ ok: false; error: PartnersError }>

export const listSuppliersFn = createServerFn({ method: 'GET' })
  .validator(ListSuppliersInputSchema)
  .handler(async ({ data }): Promise<ListSuppliersFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await supplierServer().listSuppliers(data, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
