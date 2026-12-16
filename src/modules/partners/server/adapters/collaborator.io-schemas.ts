/**
 * Schemas Zod de I/O de Colaborador — vivem na BORDA (adapters), não no domínio (C2 do review). Os tipos
 * correspondentes são escritos à mão em `../domain/collaborator/collaborator.io.ts`; guards travam o drift.
 */
import * as z from 'zod'

import { PixKeySchema } from '#shared/payment/pix-key.schema.ts'
import type * as D from '../domain/collaborator/collaborator.io.ts'

const OccupationAreaSchema = z.enum(['PARC', 'DDI', 'DCE', 'EPV'])
const EmploymentRelationshipSchema = z.enum(['CLT', 'PJ'])
const RegistrationStatusSchema = z.enum(['pre-registration', 'complete'])
/** Valores do `disableBy` do core-api; o rótulo vem do i18n. */
const DeactivationReasonSchema = z.enum([
  'DESLIGAMENTO_ABC',
  'FALECIMENTO',
  'TEMPO_CONTRATO_FINALIZADO',
  'SOLICITACAO_RESCISAO_CONTRATUAL',
])

export const ListCollaboratorsInputSchema = z.object({
  search: z.string().trim().max(120).optional(),
  active: z.boolean().optional(),
  status: RegistrationStatusSchema.optional(),
  occupationAreas: z.array(OccupationAreaSchema).optional(),
  employmentRelationships: z.array(EmploymentRelationshipSchema).optional(),
  roles: z.array(z.string().trim().max(120)).optional(),
  yearOfContract: z.int().min(1900).max(2100).optional(),
  page: z.int().min(1).default(1),
  limit: z.union([z.literal(5), z.literal(10), z.literal(25)]).default(5),
})

export const GetCollaboratorInputSchema = z.object({ id: z.string().trim().min(1).max(64) })

const TerritoryInputSchema = z.object({
  uf: z.string().trim().max(2).nullable(),
  municipality: z.string().trim().max(120).nullable(),
})

const BankAccountInputSchema = z.object({
  bank: z.string().trim().min(1).max(20),
  agency: z.string().trim().min(1).max(20),
  accountNumber: z.string().trim().min(1).max(30),
  checkDigit: z.string().trim().max(5),
})
/** A coerência entre resposta, tipos e texto é conferida no core-api (422). */
export const PwdInputSchema = z.object({
  answer: z.enum(['SIM', 'NAO', 'PREFIRO_NAO_RESPONDER']),
  types: z
    .array(z.enum(['FISICA', 'VISUAL', 'AUDITIVA', 'INTELECTUAL_MENTAL', 'TEA', 'MULTIPLA', 'OUTRA']))
    .max(7)
    .optional(),
  otherDescription: z.string().trim().max(120).optional(),
})

export const CreateCollaboratorInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.email(),
  cpf: z.string().trim().min(11).max(14),
  occupationArea: OccupationAreaSchema,
  role: z.string().trim().min(1).max(120),
  startOfContract: z.iso.date(),
  employmentRelationship: EmploymentRelationshipSchema,
  territory: TerritoryInputSchema.nullable(),
  bankAccount: BankAccountInputSchema.nullable(),
  pixKey: PixKeySchema.nullable(),
})

/** Corpo de `PATCH /collaborators/:id/complete-registration`, com os nomes do core-api. */
export const CompleteCollaboratorRegistrationInputSchema = z.object({
  id: z.string().trim().min(1).max(64),
  rg: z.string().trim().max(20).optional(),
  dateOfBirth: z.iso.date().optional(),
  genderIdentity: z.string().trim().max(60).optional(),
  /** Limite do core-api (core-api#1054). */
  genderIdentityDescription: z.string().trim().max(120).optional(),
  race: z.string().trim().max(60).optional(),
  education: z.string().trim().max(80).optional(),
  foodCategory: z.string().trim().max(60).optional(),
  foodCategoryDescription: z.string().trim().max(200).optional(),
  completeAddress: z.string().trim().max(300).optional(),
  telephone: z.string().trim().max(20).optional(),
  emergencyContactName: z.string().trim().max(200).optional(),
  emergencyContactTelephone: z.string().trim().max(20).optional(),
  allergies: z.string().trim().max(300).optional(),
  biography: z.string().trim().max(500).optional(),
  experienceInThePublicSector: z.boolean().optional(),
  /** O enum é conferido no core-api. */
  sex: z.string().trim().max(20).optional(),
  maritalStatus: z.string().trim().max(40).optional(),
  hasChildren: z.boolean().optional(),
  childrenCount: z.int().nonnegative().optional(),
  childrenAges: z.array(z.int().nonnegative()).optional(),
  pwd: PwdInputSchema.optional(),
  isOnLeave: z.boolean().optional(),
  leaveDuration: z.string().trim().max(120).optional(),
  leaveRenewable: z.boolean().optional(),
  leaveRenewalDuration: z.string().trim().max(120).optional(),
  publicSectorExperienceDuration: z.string().trim().max(120).optional(),
})

/**
 * Corpo de `PUT /collaborators/:id`. Destino de pagamento (spec 120) e território (spec 121): `null`
 * mantém o gravado e objeto substitui; não há como esvaziar pelo PUT. RG, nascimento e raça (spec 124): o
 * PUT preenche o vazio; trocar o gravado devolve 409.
 */
export const UpdateCollaboratorInputSchema = CreateCollaboratorInputSchema.extend({
  id: z.string().trim().min(1).max(64),
  rg: z.string().trim().max(20).optional(),
  dateOfBirth: z.iso.date().optional(),
  race: z.string().trim().max(60).optional(),
  /** Preenche enquanto vazio ou incompleto; completo, trava (409). */
  pwd: PwdInputSchema.optional(),
})

export const DeactivateCollaboratorInputSchema = z.object({
  id: z.string().trim().min(1).max(64),
  reason: DeactivationReasonSchema,
})

/** Corpo de `POST /collaborators/:id/reactivate`, sem motivo. */
export const ReactivateCollaboratorInputSchema = z.object({
  id: z.string().trim().min(1).max(64),
})

/**
 * Importação em lote, só CSV. O client envia o texto do arquivo. O teto de 2 MiB é medido em bytes UTF-8,
 * como o `bodyLimit` do core-api.
 */
export const ImportCollaboratorsInputSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  csv: z
    .string()
    .trim()
    .min(1)
    /** Corte barato em caracteres, antes da medida em bytes. */
    .max(4 * 1024 * 1024)
    .refine((s) => new TextEncoder().encode(s).byteLength <= 2 * 1024 * 1024, { error: 'csv-too-large' }),
})

type AssertEqual<A, B> = [A] extends [B] ? true : never

const _g_list: AssertEqual<z.infer<typeof ListCollaboratorsInputSchema>, D.ListCollaboratorsInput> = true
const _g_get: AssertEqual<z.infer<typeof GetCollaboratorInputSchema>, D.GetCollaboratorInput> = true
const _g_create: AssertEqual<z.infer<typeof CreateCollaboratorInputSchema>, D.CreateCollaboratorInput> = true
const _g_complete: AssertEqual<
  z.infer<typeof CompleteCollaboratorRegistrationInputSchema>,
  D.CompleteCollaboratorRegistrationInput
> = true
const _g_update: AssertEqual<z.infer<typeof UpdateCollaboratorInputSchema>, D.UpdateCollaboratorInput> = true
const _g_deact: AssertEqual<
  z.infer<typeof DeactivateCollaboratorInputSchema>,
  D.DeactivateCollaboratorInput
> = true
const _g_react: AssertEqual<
  z.infer<typeof ReactivateCollaboratorInputSchema>,
  D.ReactivateCollaboratorInput
> = true
const _g_import: AssertEqual<
  z.infer<typeof ImportCollaboratorsInputSchema>,
  D.ImportCollaboratorsInput
> = true

void [_g_list, _g_get, _g_create, _g_complete, _g_update, _g_deact, _g_react, _g_import]
