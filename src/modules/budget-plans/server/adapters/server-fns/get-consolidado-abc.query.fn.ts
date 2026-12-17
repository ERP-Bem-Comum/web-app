/**
 * Server function: LEITURA do Consolidado ABC (fronteira RPC única — §III). O BFF chama o core-api
 * `GET /budget-plans/consolidated-result?year=&programRef=` e entrega o `ConsolidatedAbc` PRONTO. Auth NO
 * HANDLER (§ server-fn): `createServerFn` é chamável por POST direto, então sessão + token são resolvidos
 * aqui, não só no `beforeLoad`. Zod na borda (§IX). Erro como valor (§V): a UI trata a tag.
 */
import { createServerFn } from '@tanstack/react-start'

import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { budgetPlansServer } from '#modules/budget-plans/server/adapters/budget-plans-list.composition.ts'
import { ConsolidadoAbcQuerySchema } from '#modules/budget-plans/server/adapters/consolidado-abc.io-schemas.ts'
import type { ConsolidatedAbc } from '#modules/budget-plans/server/domain/consolidado-abc.io.ts'
import type { BudgetPlansError } from '#modules/budget-plans/server/domain/errors/budget-plans.errors.ts'
import { sessionAccessError } from '../session-access-error.ts'

export type GetConsolidadoAbcFnResult =
  Readonly<{ ok: true; data: ConsolidatedAbc }> | Readonly<{ ok: false; error: BudgetPlansError }>

export const getConsolidadoAbcFn = createServerFn({ method: 'GET' })
  .validator(ConsolidadoAbcQuerySchema)
  .handler(async ({ data }): Promise<GetConsolidadoAbcFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: sessionAccessError(access.error) }
    const { accessToken } = access.value

    const r = await budgetPlansServer().getConsolidado(
      { year: data.year, programRef: data.programRef },
      accessToken,
    )
    return r.ok ? { ok: true, data: r.value } : { ok: false, error: r.error }
  })
