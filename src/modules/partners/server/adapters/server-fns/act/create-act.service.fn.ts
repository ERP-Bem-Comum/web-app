/**
 * Server function: pré-cadastro de Act (7 campos → situação Pré Cadastrado). Fronteira RPC.
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { actServer } from '../../act.composition.ts'
import { CreateActInputSchema } from '#modules/partners/server/adapters/act.io-schemas.ts'
import type { ActDetail } from '#modules/partners/server/domain/act/act.io.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'

export type CreateActFnResult =
  Readonly<{ ok: true; data: ActDetail }> | Readonly<{ ok: false; error: PartnersError }>

export const createActFn = createServerFn({ method: 'POST' })
  .validator(CreateActInputSchema)
  .handler(async ({ data }): Promise<CreateActFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await actServer().createAct(data, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
