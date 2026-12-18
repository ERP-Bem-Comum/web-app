/**
 * Server function: INICIAR CALIBRAÇÃO (`POST /api/v2/budget-plans/:id/start-calibration` — fronteira RPC única
 * §III). Auth NO HANDLER (§ server-fn). Zod na borda (§IX). Erro como valor (§V): `{ ok, data | error }` — a UI
 * trata a tag (409 → `budget-plan-not-approved` — calibração só em plano APROVADO, 404 → not-found).
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { budgetPlansServer } from '#modules/budget-plans/server/adapters/budget-plans-list.composition.ts'
import { PlanIdInputSchema } from '#modules/budget-plans/server/adapters/budget-plans-list.io-schemas.ts'
import type { LifecyclePlan } from '#modules/budget-plans/server/domain/plan-actions.io.ts'
import type { BudgetPlansError } from '#modules/budget-plans/server/domain/errors/budget-plans.errors.ts'
import { sessionAccessError } from '../session-access-error.ts'

export type StartCalibrationFnResult =
  Readonly<{ ok: true; data: LifecyclePlan }> | Readonly<{ ok: false; error: BudgetPlansError }>

export const startCalibrationFn = createServerFn({ method: 'POST' })
  .validator(PlanIdInputSchema)
  .handler(async ({ data }): Promise<StartCalibrationFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: sessionAccessError(access.error) }
    const { accessToken } = access.value

    const r = await budgetPlansServer().startCalibration(data.id, accessToken)
    return isErr(r) ? { ok: false, error: r.error } : { ok: true, data: r.value }
  })
