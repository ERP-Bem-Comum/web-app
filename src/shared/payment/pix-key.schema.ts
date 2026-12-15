import * as z from 'zod'

import { isErr } from '#shared/primitives/result.ts'

import { parsePixKey, PIX_KEY_TYPES } from './pix-key.ts'

/** Chave Pix na borda, com a regra do core-api. A recusa traz o código do motivo na mensagem. */
export const PixKeySchema = z
  .object({ keyType: z.enum(PIX_KEY_TYPES), key: z.string().trim() })
  .transform((informed, ctx) => {
    const parsed = parsePixKey(informed)
    if (isErr(parsed)) {
      ctx.addIssue({ code: 'custom', path: ['key'], message: parsed.error })
      return z.NEVER
    }
    return parsed.value
  })
