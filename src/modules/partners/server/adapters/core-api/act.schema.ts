/**
 * Zod dos responses do core-api `/api/v1/acts/*` (boundary §VI). Shape alinhado ao contrato REAL do #32
 * (`actDetailSchema`): Acordo de Cooperação Técnica institucional. `occupationArea` string TOLERANTE
 * (valor legado fora do enum não quebra o parse); `active` boolean; bankAccount/
 * pixKey objeto ou null. A lista já entrega o detalhe completo de cada item.
 */
import * as z from 'zod'

import { CoreApiPixKeySchema } from './pix-key.schema.ts'

const BankAccountDtoSchema = z.object({
  bank: z.string().trim(),
  agency: z.string().trim(),
  accountNumber: z.string().trim(),
  checkDigit: z.string().trim(),
})

export const CoreApiActItemSchema = z.object({
  id: z.string().trim(),
  actNumber: z.string().trim(),
  name: z.string().trim(),
  email: z.string().trim(),
  cnpj: z.string().trim(),
  corporateName: z.string().trim(),
  fantasyName: z.string().trim(),
  /** Texto livre: o core-api pode devolver valor legado fora do enum. */
  occupationArea: z.string().trim(),
  legalRepresentative: z.string().trim(),
  startDate: z.string().trim(),
  endDate: z.string().trim(),
  hasFinancialTransfer: z.boolean(),
  bankAccount: BankAccountDtoSchema.nullable(),
  pixKey: CoreApiPixKeySchema.nullable(),
  active: z.boolean(),
  createdAt: z.string().trim(),
  updatedAt: z.string().trim(),
  /** Contratos ativos do parceiro (#46). Resposta sem o campo vira 0. */
  contractCount: z.int().nonnegative().catch(0),
})
export type CoreApiActItem = z.infer<typeof CoreApiActItemSchema>

/** Paginação legada do core-api (nestjs-typeorm-paginate), convertida no Model em page, limit e total. */
export const CoreApiActPaginationMetaSchema = z.object({
  itemCount: z.int(),
  totalItems: z.int(),
  itemsPerPage: z.int(),
  totalPages: z.int(),
  currentPage: z.int(),
})

export const CoreApiActListSchema = z.object({
  items: z.array(CoreApiActItemSchema),
  meta: CoreApiActPaginationMetaSchema,
})

export const CoreApiActDetailSchema = CoreApiActItemSchema
export type CoreApiActDetail = z.infer<typeof CoreApiActDetailSchema>
