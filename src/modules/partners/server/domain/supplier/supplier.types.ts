/**
 * Supplier — tipos do agregado. Imutável (§IV). Status único (ativo/inativo). VOs branded para
 * documento (CPF ou CNPJ, #1022)/Email. Dados bancários + PIX coesos (nomes EN alinhados ao core-api). O catálogo de categorias é
 * uma união aberta na borda (string validada pelo core-api → `invalid-service-category`).
 */
import type { PixKey, PixKeyType } from '#shared/payment/pix-key.ts'

import type { CNPJ } from '../value-objects/cnpj.value-object.ts'
import type { CPF } from '../value-objects/cpf.value-object.ts'
import type { Email } from '../value-objects/email.value-object.ts'

export type ActivationStatus = 'active' | 'inactive'

/** Tipo de pessoa, lido do documento e nunca gravado à parte (#1022). */
export type PersonType = 'PF' | 'PJ'

/** Avaliação de serviço (§1.6). Enum fixo no front, que não consulta `GET /suppliers/service-ratings`. */
export type ServiceRating = 'RUIM' | 'REGULAR' | 'BOM' | 'OTIMO'

export type BankAccount = Readonly<{
  bank: string
  agency: string
  accountNumber: string
  checkDigit: string
}>

export type SupplierPixKeyType = PixKeyType
export type SupplierPixKey = PixKey

export type SupplierInput = Readonly<{
  name: string
  email: Email
  document: CPF | CNPJ
  /** `null` na pessoa física. */
  corporateName: string | null
  fantasyName: string | null
  serviceCategory: string
  bankAccount: BankAccount | null
  pixKey: SupplierPixKey | null
}>

export type Supplier = SupplierInput & Readonly<{ activation: ActivationStatus }>
