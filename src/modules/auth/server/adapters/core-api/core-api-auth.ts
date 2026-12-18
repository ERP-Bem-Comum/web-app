/**
 * Cliente HTTP do core-api auth — chama `/api/v2/auth/*` via `external/core-api` (resultFetch).
 * Converte o envelope de erro do backend (por `code`) em `AuthError`. NUNCA lança (tudo é `Result`).
 * Server-only (server/adapters). Contrato: contracts/core-api-auth.md.
 */
import { ok, err, isErr, type Result } from '#shared/primitives/result.ts'
import type { HttpError } from '#shared/http/http-error.types.ts'
import { parseErrorEnvelope } from '#shared/http/error-envelope.ts'
import { resultFetch } from '#external/core-api/result-fetch.ts'
import { logger } from '#external/logging/logger.ts'
import { getRequestId } from '#external/http/request-id.ts'
import type { AuthError } from '#modules/auth/server/domain/errors/auth.errors.ts'
import type {
  Approver,
  AuthTokens,
  AuthUser,
  PasswordPolicy,
} from '#modules/auth/server/domain/session/session.types.ts'
import { ApproversSchema, AuthTokensSchema, MeSchema, PasswordPolicySchema } from './auth.schema.ts'

/** Slugs do core-api → AuthError do nosso domínio (ver contracts/core-api-auth.md). */
const SLUG_TO_AUTH_ERROR: Partial<Record<string, AuthError>> = {
  'invalid-credentials': 'invalid-credentials',
  'user-disabled': 'user-disabled',
  'refresh-token-not-found': 'refresh-not-found',
  'refresh-token-revoked': 'refresh-revoked',
  'refresh-token-rotated': 'refresh-rotated',
  'refresh-token-expired': 'refresh-expired',
  unauthorized: 'unauthorized',
}

/**
 * Log de inconsistência de contrato com o core-api (server-only): o detalhe (issues do Zod) fica no
 * LOG; o chamador segue recebendo só o AuthError genérico. Ver ADR-0014.
 */
const logSchemaMismatch = (schema: string, cause: unknown): void => {
  logger.error({ err: cause, schema, request_id: getRequestId() }, 'core-api-auth:response-schema-mismatch')
}

/**
 * 429 = rate limit do core-api (anti-brute-force de login). Sinal confiável pelo STATUS — o `code` do
 * envelope varia; vira um erro acionável próprio ('rate-limited'), não o genérico 'server'.
 *
 * 400 no fluxo de reset = token inválido/expirado/usado. O core-api colapsa o slug num `code` público
 * genérico (OWASP), então o STATUS é o sinal confiável — vira 'reset-token-invalid' (a UI mostra "link
 * inválido"), distinguindo-o de rede/5xx. Não diferenciamos os 3 subcasos.
 *
 * core-api respondeu um erro que não mapeamos (contrato divergente) → vira 'server' genérico.
 */
const mapHttpToAuthError = (e: HttpError): AuthError => {
  switch (e.kind) {
    case 'http': {
      if (e.status === 429) return 'rate-limited'
      if (e.status === 400) return 'reset-token-invalid'
      const slug = parseErrorEnvelope(e.body)?.error.code
      const mapped = slug === undefined ? undefined : SLUG_TO_AUTH_ERROR[slug]
      if (mapped === undefined) {
        logger.warn(
          { status: e.status, slug, request_id: getRequestId() },
          'core-api-auth:unmapped-error-slug',
        )
      }
      return mapped ?? 'server'
    }
    case 'network':
    case 'timeout':
      return 'connectivity'
    case 'parse':
    case 'aborted':
      return 'server'
    default: {
      const exhaustive: never = e
      return exhaustive
    }
  }
}

const SESSION_REFUSAL_STATUS: ReadonlySet<number> = new Set([400, 401, 403])

/** Na renovação e no `/me` o status basta para saber que a sessão foi recusada, mesmo sem código conhecido. */
const mapHttpToSessionError = (e: HttpError): AuthError => {
  if (e.kind !== 'http' || !SESSION_REFUSAL_STATUS.has(e.status)) return mapHttpToAuthError(e)
  const slug = parseErrorEnvelope(e.body)?.error.code
  return (slug === undefined ? undefined : SLUG_TO_AUTH_ERROR[slug]) ?? 'unauthorized'
}

const toTokens = (
  r: Result<unknown, HttpError>,
  mapError: (e: HttpError) => AuthError,
): Result<AuthTokens, AuthError> => {
  if (isErr(r)) return err(mapError(r.error))
  const parsed = AuthTokensSchema.safeParse(r.value)
  if (!parsed.success) {
    logSchemaMismatch('AuthTokens', parsed.error)
    return err('server')
  }
  return ok(parsed.data)
}

export type CoreApiAuthClient = Readonly<{
  login: (input: Readonly<{ email: string; password: string }>) => Promise<Result<AuthTokens, AuthError>>
  refresh: (refreshToken: string) => Promise<Result<AuthTokens, AuthError>>
  logout: (refreshToken: string) => Promise<Result<void, AuthError>>
  revokeAllSessions: (accessToken: string) => Promise<Result<void, AuthError>>
  me: (accessToken: string) => Promise<Result<AuthUser, AuthError>>
  getPasswordPolicy: () => Promise<Result<PasswordPolicy, AuthError>>
  listApprovers: (accessToken: string) => Promise<Result<readonly Approver[], AuthError>>
  forgotPassword: (input: Readonly<{ email: string }>) => Promise<Result<void, AuthError>>
  resetPassword: (input: Readonly<{ token: string; newPassword: string }>) => Promise<Result<void, AuthError>>
}>

/** `baseUrl` = .../api/v2 (auth). `baseUrlV1` = .../api/v1 — onde vivem os aprovadores (#148). */
export const createCoreApiAuthClient = (baseUrl: string, baseUrlV1: string): CoreApiAuthClient => ({
  login: async ({ email, password }) =>
    toTokens(
      await resultFetch<unknown>(`${baseUrl}/auth/login`, { method: 'POST', body: { email, password } }),
      mapHttpToAuthError,
    ),

  refresh: async (refreshToken) =>
    toTokens(
      await resultFetch<unknown>(`${baseUrl}/auth/refresh`, { method: 'POST', body: { refreshToken } }),
      mapHttpToSessionError,
    ),

  logout: async (refreshToken) => {
    const r = await resultFetch<unknown>(`${baseUrl}/auth/logout`, { method: 'POST', body: { refreshToken } })
    return isErr(r) ? err(mapHttpToAuthError(r.error)) : ok(undefined)
  },

  /**
   * Encerrar TODAS as sessões (BE-REC-004): POST /auth/sessions/revoke-all, autenticado por access token
   * (Bearer). Sem body; 204 no sucesso (resultFetch trata 204 → ok(undefined)). Encerra também a sessão
   * atual no core-api — o cleanup local (apagar sessão + limpar cookie) fica na server-fn.
   */
  revokeAllSessions: async (accessToken) => {
    const r = await resultFetch<unknown>(`${baseUrl}/auth/sessions/revoke-all`, {
      method: 'POST',
      token: accessToken,
    })
    return isErr(r) ? err(mapHttpToAuthError(r.error)) : ok(undefined)
  },

  me: async (accessToken) => {
    const r = await resultFetch<unknown>(`${baseUrl}/auth/me`, { method: 'GET', token: accessToken })
    if (isErr(r)) return err(mapHttpToSessionError(r.error))
    const parsed = MeSchema.safeParse(r.value)
    if (!parsed.success) {
      logSchemaMismatch('Me', parsed.error)
      return err('server')
    }
    return ok(parsed.data)
  },

  /** Público (sem token): política de senha (#32). Valida o response na borda (§VI). */
  getPasswordPolicy: async () => {
    const r = await resultFetch<unknown>(`${baseUrl}/auth/password-policy`, { method: 'GET' })
    if (isErr(r)) return err(mapHttpToAuthError(r.error))
    const parsed = PasswordPolicySchema.safeParse(r.value)
    if (!parsed.success) {
      logSchemaMismatch('PasswordPolicy', parsed.error)
      return err('server')
    }
    return ok(parsed.data)
  },

  /** Aprovadores elegíveis (#148): GET /api/v1/approvers (RBAC user:list). name null → fallback p/ o id. */
  listApprovers: async (accessToken) => {
    const r = await resultFetch<unknown>(`${baseUrlV1}/approvers`, { method: 'GET', token: accessToken })
    if (isErr(r)) return err(mapHttpToAuthError(r.error))
    const parsed = ApproversSchema.safeParse(r.value)
    if (!parsed.success) {
      logSchemaMismatch('Approvers', parsed.error)
      return err('server')
    }
    return ok(parsed.data.items.map((u) => ({ id: u.id, name: u.name ?? u.id })))
  },

  /**
   * Recuperação de senha: POST /auth/forgot-password { email }. Anti-enumeração (BE-REC-003): o core-api
   * responde SEMPRE 202, sem revelar se o e-mail existe — dispara `PasswordResetRequested`. Não há body de
   * sucesso para validar; só distinguimos "completou" (ok) de "não completou" (AuthError de rede/5xx).
   */
  forgotPassword: async ({ email }) => {
    const r = await resultFetch<unknown>(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      body: { email },
    })
    return isErr(r) ? err(mapHttpToAuthError(r.error)) : ok(undefined)
  },

  /**
   * Redefinição de senha (#038): POST /auth/reset-password { token, newPassword }. 400 = token
   * inválido/expirado/usado → mapeado por STATUS para 'reset-token-invalid' (a UI mostra "link inválido").
   * Sem body de sucesso para validar; só distinguimos "completou" (ok) de erro de rede/5xx/400.
   */
  resetPassword: async ({ token, newPassword }) => {
    const r = await resultFetch<unknown>(`${baseUrl}/auth/reset-password`, {
      method: 'POST',
      body: { token, newPassword },
    })
    return isErr(r) ? err(mapHttpToAuthError(r.error)) : ok(undefined)
  },
})
