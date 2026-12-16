/**
 * Colaborador — tipos de I/O do domínio (PUROS, sem Zod — C2 do review). Os schemas Zod correspondentes
 * vivem em `../../adapters/collaborator.io-schemas.ts` (a borda). Nomes de campos do complete-registration
 * e valores de `disableBy` alinhados ao contrato REAL do core-api.
 */
import type { StoredPixKey } from '#shared/payment/pix-key.ts'
import type {
  RegistrationStatus,
  ActivationStatus,
  EmploymentRelationship,
  OccupationArea,
  DeactivationReason,
  Territory,
  BankAccount,
  CollaboratorPixKey,
  Pwd,
  PwdAnswer,
  PwdType,
} from './collaborator.types.ts'

/**
 * Resposta de PcD enviada (spec 131). Precisa vir completa — "Sim" com ao menos um tipo e, com "Outra",
 * o texto; tipos e texto só existem com "Sim" (o core-api recusa com 422).
 */
export interface PwdInput {
  answer: PwdAnswer
  types?: PwdType[]
  otherDescription?: string
}

export interface ListCollaboratorsInput {
  search?: string
  active?: boolean
  status?: RegistrationStatus
  occupationAreas?: OccupationArea[]
  employmentRelationships?: EmploymentRelationship[]
  roles?: string[]
  yearOfContract?: number
  page: number
  limit: 5 | 10 | 25
}

export interface GetCollaboratorInput {
  id: string
}

export interface CreateCollaboratorInput {
  name: string
  email: string
  cpf: string
  occupationArea: OccupationArea
  role: string
  /** Data no formato AAAA-MM-DD. */
  startOfContract: string
  employmentRelationship: EmploymentRelationship
  /** Na edição, `null` mantém o gravado; objeto valida e substitui. */
  territory: Territory | null
  /** Na edição, `null` mantém o gravado; objeto valida e substitui. */
  bankAccount: BankAccount | null
  /** Na edição, `null` mantém o gravado; objeto valida e substitui. */
  pixKey: CollaboratorPixKey | null
}

export interface CompleteCollaboratorRegistrationInput {
  id: string
  rg?: string
  dateOfBirth?: string
  genderIdentity?: string
  /** Só com `genderIdentity` igual a `'OUTRO'` (core-api#1054). */
  genderIdentityDescription?: string
  race?: string
  education?: string
  foodCategory?: string
  foodCategoryDescription?: string
  completeAddress?: string
  telephone?: string
  emergencyContactName?: string
  emergencyContactTelephone?: string
  allergies?: string
  biography?: string
  experienceInThePublicSector?: boolean
  /** O enum é conferido no core-api. */
  sex?: string
  maritalStatus?: string
  hasChildren?: boolean
  childrenCount?: number
  childrenAges?: number[]
  /** Ausente mantém o gravado (spec 131). */
  pwd?: PwdInput
  isOnLeave?: boolean
  leaveDuration?: string
  leaveRenewable?: boolean
  leaveRenewalDuration?: string
  publicSectorExperienceDuration?: string
}

/**
 * Corpo do PUT. Destino de pagamento (spec 120) e território (spec 121): `null` mantém o gravado e objeto
 * substitui. RG, nascimento e raça (spec 124) são preenchidos uma vez: ausente ou igual mantém, diferente
 * é recusado (409). A resposta de PcD (spec 131) é aceita enquanto a gravada estiver vazia ou incompleta.
 */
export type UpdateCollaboratorInput = CreateCollaboratorInput & {
  id: string
  rg?: string
  dateOfBirth?: string
  race?: string
  pwd?: PwdInput
}

export interface DeactivateCollaboratorInput {
  id: string
  reason: DeactivationReason
}

export interface ReactivateCollaboratorInput {
  id: string
}

export interface ImportCollaboratorsInput {
  filename: string
  csv: string
}

/** Resultado da importação: as linhas criadas e as recusadas, com o motivo. */
export type CollaboratorImportResult = Readonly<{
  created: number
  failed: readonly Readonly<{ line: number; error: string }>[]
}>

export type CollaboratorListItem = Readonly<{
  id: string
  name: string
  email: string
  /** Texto livre: o core-api pode devolver valor legado fora do enum. */
  occupationArea: string
  role: string
  registration: RegistrationStatus
  activation: ActivationStatus
  contractCount: number
  /** O core-api aponta que a chave Pix gravada precisa de correção. */
  pixKeyNeedsCorrection: boolean
}>

export type CollaboratorDetail = CollaboratorListItem &
  Readonly<{
    cpf: string
    startOfContract: string
    employmentRelationship: EmploymentRelationship
    /** Os dados da 2ª etapa ficam ausentes enquanto o cadastro não é completado. */
    rg?: string
    dateOfBirth?: string
    completeAddress?: string
    telephone?: string
    emergencyContactName?: string
    emergencyContactTelephone?: string
    genderIdentity?: string
    /** Só com `genderIdentity` igual a `'OUTRO'` (core-api#1054). */
    genderIdentityDescription?: string
    race?: string
    allergies?: string
    foodCategory?: string
    foodCategoryDescription?: string
    education?: string
    biography?: string
    experienceInThePublicSector?: boolean
    sex?: string
    maritalStatus?: string
    hasChildren?: boolean
    childrenCount?: number
    childrenAges?: number[]
    /** Ausente quando a pergunta não foi respondida (spec 131). */
    pwd?: Pwd
    isOnLeave?: boolean
    leaveDuration?: string
    leaveRenewable?: boolean
    leaveRenewalDuration?: string
    publicSectorExperienceDuration?: string
    territory: Territory | null
    bankAccount: BankAccount | null
    pixKey: StoredPixKey | null
  }>

export type CollaboratorListResponse = Readonly<{
  items: readonly CollaboratorListItem[]
  meta: Readonly<{ page: number; limit: number; total: number }>
}>
