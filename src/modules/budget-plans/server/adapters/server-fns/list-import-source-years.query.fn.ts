/**
 * Server function: anos de ORIGEM do "Criar a partir do ano de" (spec 134). Fronteira RPC única (§III); auth NO
 * HANDLER; Zod na borda (§IX); erro como valor (§V).
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { budgetPlansServer } from '#modules/budget-plans/server/adapters/budget-plans-list.composition.ts'
import { ListImportSourceYearsInputSchema } from '#modules/budget-plans/server/adapters/budget-plans-list.io-schemas.ts'
import type { BudgetPlansError } from '#modules/budget-plans/server/domain/errors/budget-plans.errors.ts'
import { sessionAccessError } from '../session-access-error.ts'

export type ListImportSourceYearsFnResult =
  Readonly<{ ok: true; data: readonly number[] }> | Readonly<{ ok: false; error: BudgetPlansError }>

export const listImportSourceYearsFn = createServerFn({ method: 'GET' })
  .validator(ListImportSourceYearsInputSchema)
  .handler(async ({ data }): Promise<ListImportSourceYearsFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: sessionAccessError(access.error) }
    const { accessToken } = access.value

    const r = await budgetPlansServer().listImportSourceYears(data.programRef, accessToken)
    return isErr(r) ? { ok: false, error: r.error } : { ok: true, data: r.value }
  })
