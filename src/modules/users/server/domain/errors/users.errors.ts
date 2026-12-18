import type { TelephoneError } from '#shared/contact/telephone.ts'

/**
 * UsersError — erro do módulo de Gestão de Usuários propagado pelo BFF (string union). A UI nunca olha
 * status HTTP — trata só a tag i18n derivada via `usersErrorTag` (§V). Espelha o `PartnersError`.
 */
export type UsersError =
  | TelephoneError
  | 'not-found'
  | 'validation'
  | 'email-taken'
  | 'invalid-current-password'
  | 'password-weak'
  | 'password-too-short'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'connectivity'
  | 'server'
