import * as z from 'zod'

import { isErr } from '#shared/primitives/result.ts'

import { parseTelephone } from './telephone.ts'

/** Telefone informado num formulário, com a regra do core-api. A recusa traz o código do motivo na mensagem. */
export const TelephoneSchema = z
  .string()
  .trim()
  .transform((informed, ctx): string => {
    const parsed = parseTelephone(informed)
    if (isErr(parsed)) {
      ctx.addIssue({ code: 'custom', message: parsed.error })
      return z.NEVER
    }
    return parsed.value
  })
