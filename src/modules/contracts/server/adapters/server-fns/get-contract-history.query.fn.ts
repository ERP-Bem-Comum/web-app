import { createServerFn } from '@tanstack/react-start'
import * as z from 'zod'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { contractsServer } from '../contracts.composition.ts'
import type { ContractsError } from '#modules/contracts/server/adapters/contracts-shared.types.ts'
import type { ContractHistoryEvent } from '#modules/contracts/server/adapters/contracts-shared.types.ts'

const GetHistoryInputSchema = z.object({ id: z.uuid() })

export type GetContractHistoryFnResult =
  | Readonly<{ ok: true; data: readonly ContractHistoryEvent[] }>
  | Readonly<{ ok: false; error: ContractsError }>

export const getContractHistoryFn = createServerFn({ method: 'GET' })
  .validator(GetHistoryInputSchema)
  .handler(async ({ data }): Promise<GetContractHistoryFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await contractsServer().getContractHistory(data.id, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
