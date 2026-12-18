/**
 * Zod dos responses do core-api `/api/v1/collaborators/*` (boundary §VI). Valida o que entra do backend
 * antes de virar Model. Shapes alinhados ao contrato REAL (schemas.ts do core-api): `occupationArea` é
 * string (valores legados possíveis), paginação é a meta legada nestjs-typeorm-paginate. `.strip()` (default
 * Zod) descarta extras — não usar `.loose()` (vazaria PII não validada).
 */
import * as z from 'zod'

import { CoreApiPixKeySchema } from './pix-key.schema.ts'

export const CoreApiCollaboratorItemSchema = z.object({
  id: z.string().trim(),
  name: z.string().trim(),
  /**
   * Sem validar o formato: a base legada tem e-mails malformados, e um deles não pode derrubar a lista
   * inteira.
   */
  email: z.string().trim(),
  occupationArea: z.string().trim(),
  role: z.string().trim(),
  status: z.enum(['PreRegistration', 'Complete']),
  active: z.boolean(),
  /** Contratos ativos do parceiro (#46). Resposta sem o campo vira 0. */
  contractCount: z.int().nonnegative().catch(0),
  pixKey: CoreApiPixKeySchema.nullable().catch(null),
})
export type CoreApiCollaboratorItem = z.infer<typeof CoreApiCollaboratorItemSchema>

/** Paginação legada do core-api (nestjs-typeorm-paginate), convertida no Model em page, limit e total. */
export const CoreApiPaginationMetaSchema = z.object({
  itemCount: z.int(),
  totalItems: z.int(),
  itemsPerPage: z.int(),
  totalPages: z.int(),
  currentPage: z.int(),
})

export const CoreApiCollaboratorListSchema = z.object({
  items: z.array(CoreApiCollaboratorItemSchema),
  meta: CoreApiPaginationMetaSchema,
})

const BankAccountDtoSchema = z.object({
  bank: z.string().trim(),
  agency: z.string().trim(),
  accountNumber: z.string().trim(),
  checkDigit: z.string().trim(),
})
/**
 * Detalhe do colaborador. Os campos da 2ª etapa podem vir `null` ou ausentes no pré-cadastro e na base
 * legada.
 */
export const CoreApiCollaboratorDetailSchema = CoreApiCollaboratorItemSchema.extend({
  cpf: z.string().trim(),
  startOfContract: z.string().trim(),
  employmentRelationship: z.enum(['CLT', 'PJ']),
  rg: z.string().trim().nullish(),
  dateOfBirth: z.string().trim().nullish(),
  completeAddress: z.string().trim().nullish(),
  telephone: z.string().trim().nullish(),
  emergencyContactName: z.string().trim().nullish(),
  emergencyContactTelephone: z.string().trim().nullish(),
  genderIdentity: z.string().trim().nullish(),
  genderIdentityDescription: z.string().trim().nullish(),
  race: z.string().trim().nullish(),
  allergies: z.string().trim().nullish(),
  foodCategory: z.string().trim().nullish(),
  foodCategoryDescription: z.string().trim().nullish(),
  education: z.string().trim().nullish(),
  biography: z.string().trim().nullish(),
  experienceInThePublicSector: z.boolean().nullish(),
  sex: z.string().trim().nullish(),
  maritalStatus: z.string().trim().nullish(),
  hasChildren: z.boolean().nullish(),
  childrenCount: z.int().nullish(),
  childrenAges: z.array(z.int()).nullish(),
  /** Um core-api anterior à spec 131 não envia o objeto; o detalhe abre como não respondido. */
  pwd: z
    .object({
      answer: z.enum(['SIM', 'NAO', 'PREFIRO_NAO_RESPONDER']),
      types: z.array(
        z.enum(['FISICA', 'VISUAL', 'AUDITIVA', 'INTELECTUAL_MENTAL', 'TEA', 'MULTIPLA', 'OUTRA']),
      ),
      otherDescription: z.string().trim().nullable(),
    })
    .nullable()
    .catch(null),
  isOnLeave: z.boolean().nullish(),
  leaveDuration: z.string().trim().nullish(),
  leaveRenewable: z.boolean().nullish(),
  leaveRenewalDuration: z.string().trim().nullish(),
  publicSectorExperienceDuration: z.string().trim().nullish(),
  territory: z
    .object({ uf: z.string().trim().nullable(), municipality: z.string().trim().nullable() })
    .nullable()
    .catch(null),
  bankAccount: BankAccountDtoSchema.nullable().catch(null),
})
export type CoreApiCollaboratorDetail = z.infer<typeof CoreApiCollaboratorDetailSchema>

/** Relatório parcial da importação, sempre com status 200. */
export const CoreApiImportResultSchema = z.object({
  created: z.int(),
  failed: z.array(z.object({ line: z.int(), error: z.string().trim() })),
})
