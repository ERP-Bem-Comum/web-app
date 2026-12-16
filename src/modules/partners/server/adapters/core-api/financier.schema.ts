/**
 * Zod dos responses do core-api `/api/v1/financiers/*` (boundary §VI). Shape alinhado ao contrato REAL
 * (`financier-schemas.ts`): list = detail; `active` boolean. `.strip()` descarta extras (datas).
 */
import * as z from 'zod'

import { CoreApiPixKeySchema } from './pix-key.schema.ts'

const BankAccountDtoSchema = z.object({
  bank: z.string().trim(),
  agency: z.string().trim(),
  accountNumber: z.string().trim(),
  checkDigit: z.string().trim(),
})
export const CoreApiFinancierItemSchema = z.object({
  id: z.string().trim(),
  name: z.string().trim(),
  corporateName: z.string().trim(),
  legalRepresentative: z.string().trim(),
  cnpj: z.string().trim(),
  telephone: z.string().trim(),
  address: z.string().trim(),
  active: z.boolean(),
  /** Contratos ativos do parceiro (#46). Resposta sem o campo vira 0. */
  contractCount: z.int().nonnegative().catch(0),
})
export type CoreApiFinancierItem = z.infer<typeof CoreApiFinancierItemSchema>

export const CoreApiFinancierPaginationMetaSchema = z.object({
  itemCount: z.int(),
  totalItems: z.int(),
  itemsPerPage: z.int(),
  totalPages: z.int(),
  currentPage: z.int(),
})

export const CoreApiFinancierListSchema = z.object({
  items: z.array(CoreApiFinancierItemSchema),
  meta: CoreApiFinancierPaginationMetaSchema,
})

/** Detalhe do financiador: o item da lista com o destino de pagamento (#40), que pode faltar no legado. */
export const CoreApiFinancierDetailSchema = CoreApiFinancierItemSchema.extend({
  bankAccount: BankAccountDtoSchema.nullable().catch(null),
  pixKey: CoreApiPixKeySchema.nullable().catch(null),
})
export type CoreApiFinancierDetail = z.infer<typeof CoreApiFinancierDetailSchema>
