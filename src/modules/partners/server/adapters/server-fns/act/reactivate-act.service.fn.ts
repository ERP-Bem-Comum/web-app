/**
 * Server function: reativar um Act (idempotente). Fronteira RPC.
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { actServer } from '../../act.composition.ts'
import { ReactivateActInputSchema } from '#modules/partners/server/adapters/act.io-schemas.ts'
import type { ActDetail } from '#modules/partners/server/domain/act/act.io.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'

export type ReactivateActFnResult =
  Readonly<{ ok: true; data: ActDetail }> | Readonly<{ ok: false; error: PartnersError }>

export const reactivateActFn = createServerFn({ method: 'POST' })
  .validator(ReactivateActInputSchema)
  .handler(async ({ data }): Promise<ReactivateActFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await actServer().reactivateAct(data.id, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
