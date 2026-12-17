import { createServerFn } from '@tanstack/react-start'
import * as z from 'zod'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { contractsServer } from '../contracts.composition.ts'
import type { Contract } from '#modules/contracts/server/domain/contracts.types.ts'
import type { ContractsError } from '#modules/contracts/server/adapters/contracts-shared.types.ts'

const GetContractInputSchema = z.object({ id: z.uuid() })

export type GetContractFnResult =
  Readonly<{ ok: true; data: Contract }> | Readonly<{ ok: false; error: ContractsError }>

export const getContractFn = createServerFn({ method: 'GET' })
  .validator(GetContractInputSchema)
  .handler(async ({ data }): Promise<GetContractFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await contractsServer().getContract(data.id, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
