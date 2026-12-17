/**
 * Server function: editar os 7 campos cadastrais de um Act (PUT). Fronteira RPC.
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { actServer } from '../../act.composition.ts'
import { UpdateActInputSchema } from '#modules/partners/server/adapters/act.io-schemas.ts'
import type { ActDetail } from '#modules/partners/server/domain/act/act.io.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'

export type UpdateActFnResult =
  Readonly<{ ok: true; data: ActDetail }> | Readonly<{ ok: false; error: PartnersError }>

export const updateActFn = createServerFn({ method: 'POST' })
  .validator(UpdateActInputSchema)
  .handler(async ({ data }): Promise<UpdateActFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await actServer().updateAct(data, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
