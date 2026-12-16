import * as z from 'zod'

import { PIX_KEY_TYPES } from '#shared/payment/pix-key.ts'

/**
 * Chave Pix gravada, como o core-api a devolve. Sem `needsCorrection`, de um core-api anterior ao
 * ADR-0082, a chave é lida como a que não precisa de correção.
 */
export const CoreApiPixKeySchema = z.object({
  keyType: z.enum(PIX_KEY_TYPES),
  key: z.string().trim(),
  needsCorrection: z.boolean().default(false),
})
