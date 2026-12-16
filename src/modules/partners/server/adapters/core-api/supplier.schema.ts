/**
 * Zod dos responses do core-api `/api/v1/suppliers/*` (boundary §VI). Shape alinhado ao contrato REAL
 * (`supplier-schemas.ts`): list = detail completo; documento CPF ou CNPJ (#1022); `active` boolean (derivado de status); bankAccount/pixKey
 * objeto ou null; `pixKey.keyType` enum com `random-key`. `.strip()` descarta extras (createdAt/updatedAt).
 */
import * as z from 'zod'

import { CoreApiPixKeySchema } from './pix-key.schema.ts'

const BankAccountDtoSchema = z.object({
  bank: z.string().trim(),
  agency: z.string().trim(),
  accountNumber: z.string().trim(),
  checkDigit: z.string().trim(),
})

export const CoreApiSupplierItemSchema = z.object({
  id: z.string().trim(),
  name: z.string().trim(),
  email: z.string().trim(),
  /**
   * CPF ou CNPJ (#1022). `cnpj` é o alias antigo, e os dois são opcionais para não depender da ordem dos
   * deploys.
   */
  document: z.string().trim().optional(),
  personType: z.enum(['PF', 'PJ']).optional(),
  cnpj: z.string().trim().optional(),
  /** `null` na pessoa física. */
  corporateName: z.string().trim().nullable(),
  fantasyName: z.string().trim().nullable(),
  serviceCategory: z.string().trim(),
  bankAccount: BankAccountDtoSchema.nullable(),
  pixKey: CoreApiPixKeySchema.nullable(),
  active: z.boolean(),
  /** Texto livre: nível desconhecido vira `null` no Model. */
  serviceRating: z.string().trim().nullish(),
  ratingComment: z.string().trim().nullish(),
  /** Contratos ativos do parceiro (#46). Resposta sem o campo vira 0. */
  contractCount: z.int().nonnegative().catch(0),
})
export type CoreApiSupplierItem = z.infer<typeof CoreApiSupplierItemSchema>

export const CoreApiSupplierPaginationMetaSchema = z.object({
  itemCount: z.int(),
  totalItems: z.int(),
  itemsPerPage: z.int(),
  totalPages: z.int(),
  currentPage: z.int(),
})

export const CoreApiSupplierListSchema = z.object({
  items: z.array(CoreApiSupplierItemSchema),
  meta: CoreApiSupplierPaginationMetaSchema,
})

export const CoreApiSupplierDetailSchema = CoreApiSupplierItemSchema
export type CoreApiSupplierDetail = z.infer<typeof CoreApiSupplierDetailSchema>

/** Resposta de `GET /suppliers/service-categories`, com os 39 códigos legados. */
export const CoreApiServiceCategoriesSchema = z.array(z.string().trim())
