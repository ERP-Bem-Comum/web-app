/**
 * Supplier — tipos de I/O do domínio (PUROS, sem Zod — C2 do review). Os schemas Zod correspondentes
 * vivem em `../../adapters/supplier.io-schemas.ts` (a borda). Alinhado ao contrato REAL: query
 * page/limit/order/search/active/categories; create/update = PUT total; bankAccount/pixKey coesos (ou null).
 */
import type { StoredPixKey } from '#shared/payment/pix-key.ts'
import type {
  ActivationStatus,
  BankAccount,
  PersonType,
  SupplierPixKey,
  ServiceRating,
} from './supplier.types.ts'

export interface ListSuppliersInput {
  search?: string
  active?: boolean
  categories?: string[]
  order: 'ASC' | 'DESC'
  page: number
  limit: number
}

export interface GetSupplierInput {
  id: string
}

export interface CreateSupplierInput {
  name: string
  email: string
  /** CPF ou CNPJ, com ou sem máscara; o client do core-api normaliza (#1022). */
  document: string
  /** `null` na pessoa física, que o core-api recusa com este campo preenchido (422). */
  corporateName: string | null
  fantasyName: string | null
  serviceCategory: string
  bankAccount: BankAccount | null
  pixKey: SupplierPixKey | null
  /** Avaliação de serviço (§1.6); `null` é sem avaliação. */
  serviceRating: ServiceRating | null
  ratingComment: string | null
}

export type UpdateSupplierInput = CreateSupplierInput & { id: string }

export interface DeactivateSupplierInput {
  id: string
}

export interface ReactivateSupplierInput {
  id: string
}

export type SupplierListItem = Readonly<{
  id: string
  name: string
  email: string
  /** CPF (11) ou CNPJ (14), sem máscara. */
  document: string
  personType: PersonType
  corporateName: string | null
  fantasyName: string | null
  serviceCategory: string
  activation: ActivationStatus
  contractCount: number
  /** O core-api aponta que a chave Pix gravada precisa de correção. */
  pixKeyNeedsCorrection: boolean
}>

export type SupplierDetail = SupplierListItem &
  Readonly<{
    bankAccount: BankAccount | null
    pixKey: StoredPixKey | null
    /** Avaliação de serviço (§1.6); nível desconhecido vira `null`. */
    serviceRating: ServiceRating | null
    ratingComment: string | null
  }>

export type SupplierListResponse = Readonly<{
  items: readonly SupplierListItem[]
  meta: Readonly<{ page: number; limit: number; total: number }>
}>
