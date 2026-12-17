/**
 * Server function: criar Programa (POST /api/v1/programs). RBAC `program:write` cobrado pelo core-api.
 */
import { createServerFn } from '@tanstack/react-start'

import { isErr } from '#shared/primitives/result.ts'
import { requestSessionAccess } from '#modules/auth/public-api/index.ts'
import { programsServer } from '../programs.composition.ts'
import { CreateProgramInputSchema } from '#modules/programs/server/adapters/programs.io-schemas.ts'
import type { CreatedProgram } from '#modules/programs/server/domain/program.io.ts'
import type { ProgramsError } from '#modules/programs/server/domain/errors/programs.errors.ts'

export type CreateProgramFnResult =
  Readonly<{ ok: true; data: CreatedProgram }> | Readonly<{ ok: false; error: ProgramsError }>

export const createProgramFn = createServerFn({ method: 'POST' })
  .validator(CreateProgramInputSchema)
  .handler(async ({ data }): Promise<CreateProgramFnResult> => {
    const access = await requestSessionAccess()
    if (!access.ok) return { ok: false, error: access.error }
    const { accessToken } = access.value

    const r = await programsServer().createProgram(data, accessToken)
    if (isErr(r)) return { ok: false, error: r.error }
    return { ok: true, data: r.value }
  })
