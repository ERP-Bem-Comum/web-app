/**
 * Model do client (client-data) — tipos de I/O do repository de Users, espelhando `user.io.ts`. Tipos
 * locais (não importa server/domain nem public-api — boundary §I).
 */
import * as z from 'zod'

import { TelephoneSchema } from '#shared/contact/telephone.schema.ts'

export type UserActivation = 'active' | 'inactive'
export type UserStatusFilter = 'active' | 'inactive' | 'all'

export type UserListItem = Readonly<{
  id: string
  name: string
  email: string
  activation: UserActivation
}>

export type UserListResponse = Readonly<{
  items: readonly UserListItem[]
  meta: Readonly<{ page: number; limit: number; total: number }>
}>

/** Filtros da listagem. A server function os valida. */
export type UserListInput = Readonly<{
  search?: string
  status: UserStatusFilter
  page: number
  pageSize: 5 | 10 | 25
}>

/** Criação (`POST /users`). */
export type CreateUserInput = Readonly<{
  name: string
  cpf: string
  email: string
  telephone: string
  /**
   * Concede "Aprovador em Massa" (papel `etl:mass-approver`). Enviado só quando `true`, que exige a
   * permissão `user:assign-role` de quem cria.
   */
  massApprovalPermission?: boolean
}>

export type CreatedUser = Readonly<{ id: string }>

/** Detalhe (`GET /users/:id`). Nome, CPF e telefone ausentes no core-api chegam como texto vazio. */
export type UserDetail = Readonly<{
  id: string
  name: string
  email: string
  cpf: string
  telephone: string
  imageUrl: string | null
  active: boolean
  massApprovalPermission: boolean
}>

/** Edição (`PUT /users/:id`). */
export type UpdateUserInput = Readonly<{
  name: string
  cpf: string
  email: string
  telephone: string
}>

/** Edição do próprio perfil (`PUT /me`). O CPF é imutável. */
export type UpdateMeInput = Readonly<{
  name: string
  email: string
  telephone: string
}>

/** Troca de senha autenticada. */
export type ChangePasswordInput = Readonly<{
  currentPassword: string
  newPassword: string
}>

const onlyDigits = (raw: string): string => raw.replace(/\D/g, '')

/** CPF: aceita com/sem máscara; normaliza para 11 dígitos (o server fn aceita 11–14). */
export const CpfFieldSchema = z
  .string()
  .trim()
  .transform(onlyDigits)
  .refine((d) => d.length === 11, { error: 'cpf-invalid' })

/** Formulário de inclusão de Usuário — campos VALIDADOS que vão ao POST /users (4 campos; compartilhado
 * com a edição). O checkbox "Aprovador em Massa" fica fora daqui (vive no estado do controller do create e
 * é lido direto pela page) para não acoplar a edição. */
export const UserFormSchema = z.object({
  name: z.string().trim().min(1).max(200),
  cpf: CpfFieldSchema,
  email: z.email(),
  telephone: TelephoneSchema,
})
export type UserFormValues = z.infer<typeof UserFormSchema>
