/**
 * Collaborator (PF) — tipos do agregado. Imutável (§IV). Status DUPLO e ortogonal: `registration`
 * (situação cadastral: pré → completo) × `activation` (ativo/inativo). VOs branded para CPF/Email.
 */
import type { PixKey, PixKeyType } from '#shared/payment/pix-key.ts'

import type { CPF } from '../value-objects/cpf.value-object.ts'
import type { Email } from '../value-objects/email.value-object.ts'

export type RegistrationStatus = 'pre-registration' | 'complete'
export type ActivationStatus = 'active' | 'inactive'
export type OccupationArea = 'PARC' | 'DDI' | 'DCE' | 'EPV'
export type EmploymentRelationship = 'CLT' | 'PJ'

/** UF (sigla do IBGE) e município em texto livre, ambos opcionais (#42). */
export type Territory = Readonly<{ uf: string | null; municipality: string | null }>

/** Conta bancária, na mesma forma da do fornecedor (#40). */
export type BankAccount = Readonly<{
  bank: string
  agency: string
  accountNumber: string
  checkDigit: string
}>
export type CollaboratorPixKeyType = PixKeyType
export type CollaboratorPixKey = PixKey

/** Códigos do core-api para Pessoa com Deficiência (spec 131); o rótulo vem do i18n. */
export type PwdAnswer = 'SIM' | 'NAO' | 'PREFIRO_NAO_RESPONDER'
export type PwdType = 'FISICA' | 'VISUAL' | 'AUDITIVA' | 'INTELECTUAL_MENTAL' | 'TEA' | 'MULTIPLA' | 'OUTRA'
/** Resposta gravada. "Sim" sem tipo = dado anterior à spec 131, incompleto (fica aberto para preencher). */
export type Pwd = Readonly<{
  answer: PwdAnswer
  types: readonly PwdType[]
  otherDescription: string | null
}>

/** Valores do `disableBy` do core-api; o rótulo vem do i18n. */
export type DeactivationReason =
  'DESLIGAMENTO_ABC' | 'FALECIMENTO' | 'TEMPO_CONTRATO_FINALIZADO' | 'SOLICITACAO_RESCISAO_CONTRATUAL'

/** Os 7 campos do pré-cadastro (dados ABC). */
export type PreRegistrationInput = Readonly<{
  name: string
  email: Email
  cpf: CPF
  occupationArea: OccupationArea
  role: string
  startOfContract: string
  employmentRelationship: EmploymentRelationship
}>

export type Collaborator = PreRegistrationInput &
  Readonly<{
    registration: RegistrationStatus
    activation: ActivationStatus
    deactivationReason: DeactivationReason | null
  }>
