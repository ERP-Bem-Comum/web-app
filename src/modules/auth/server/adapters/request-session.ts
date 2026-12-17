import { createServerOnlyFn } from '@tanstack/react-start'
import { appendResponseHeader, getCookie } from '@tanstack/react-start/server'

import { clearSessionCookieHeader, SESSION_COOKIE_NAME } from '#external/session/cookie.ts'
import {
  createGetCurrentSession,
  createGetSessionAccess,
  type CurrentSession,
  type SessionAccess,
  type SessionAccessError,
} from '#modules/auth/server/application/queries/session-access.use-case.ts'
import type { SessionId } from '#modules/auth/server/domain/session/session.types.ts'
import type { Result } from '#shared/primitives/result.ts'

import { authServer } from './auth.composition.ts'

/** Acrescenta em vez de substituir: no SSR a resposta é a da página, que pode ter outros cookies. */
const clearSessionCookie = (): void => {
  appendResponseHeader('Set-Cookie', clearSessionCookieHeader())
}

const sessionIdOfRequest = (): SessionId | undefined =>
  getCookie(SESSION_COOKIE_NAME) as SessionId | undefined

/**
 * Acesso da requisição atual ao core-api, para usar dentro de uma server function. Não é uma server
 * function de propósito: ela seria um endereço que entrega o token ao navegador.
 */
export const requestSessionAccess = createServerOnlyFn(
  (): Promise<Result<SessionAccess, SessionAccessError>> =>
    createGetSessionAccess({
      resolveSession: authServer().resolveSession,
      onSessionEnded: clearSessionCookie,
    })(sessionIdOfRequest()),
)

/** Situação de quem fez a requisição atual. Consulta o core-api. */
export const requestCurrentSession = createServerOnlyFn((): Promise<CurrentSession> => {
  const { resolveSession, getMe } = authServer()
  return createGetCurrentSession({ resolveSession, getMe, onSessionEnded: clearSessionCookie })(
    sessionIdOfRequest(),
  )
})
