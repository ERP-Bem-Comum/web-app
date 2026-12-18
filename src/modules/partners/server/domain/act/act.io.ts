/**
 * Act — tipos de I/O do domínio (PUROS, sem Zod — C2 do review). Os schemas Zod correspondentes vivem
 * em `../../adapters/act.io-schemas.ts` (a borda). Nomes/valores alinhados ao contrato REAL do core-api
 * (`/api/v1/acts/*`, #32): Acordo de Cooperação Técnica institucional (CNPJ + vigência + repasse).
 */
import type { StoredPixKey } from '#shared/payment/pix-key.ts'
import type { BankAccount, PixKey, OccupationArea } from './act.types.ts'

export interface ListActsInput {
  search?: string
  active?: boolean
  hasFinancialTransfer?: boolean
  occupationArea?: OccupationArea
  order: 'ASC' | 'DESC'
  page: number
  limit: number
}

export interface GetActInput {
  id: string
}

export interface CreateActInput {
  actNumber: string
  name: string
  email: string
  cnpj: string
  corporateName: string
  fantasyName: string
  occupationArea: OccupationArea
  legalRepresentative: string
  /** Data no formato AAAA-MM-DD. */
  startDate: string
  /** Data no formato AAAA-MM-DD, depois do início. */
  endDate: string
  hasFinancialTransfer: boolean
  bankAccount: BankAccount | null
  pixKey: PixKey | null
}

export type UpdateActInput = CreateActInput & { id: string }

export interface DeactivateActInput {
  id: string
}

export interface ReactivateActInput {
  id: string
}

export type ActListItem = Readonly<{
  id: string
  actNumber: string
  name: string
  email: string
  corporateName: string
  fantasyName: string
  /** Texto livre: o core-api pode devolver valor legado fora do enum. */
  occupationArea: string
  hasFinancialTransfer: boolean
  active: boolean
  contractCount: number
  /** O core-api aponta que a chave Pix gravada precisa de correção. */
  pixKeyNeedsCorrection: boolean
}>

export type ActDetail = ActListItem &
  Readonly<{
    cnpj: string
    legalRepresentative: string
    startDate: string
    endDate: string
    bankAccount: BankAccount | null
    pixKey: StoredPixKey | null
    createdAt: string
    updatedAt: string
  }>

export type ActListResponse = Readonly<{
  items: readonly ActListItem[]
  meta: Readonly<{ page: number; limit: number; total: number }>
}>
