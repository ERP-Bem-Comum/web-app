import { err, isErr, ok, type Result } from '#shared/primitives/result.ts'
import type { AuthError } from '#modules/auth/server/domain/errors/auth.errors.ts'
import { isSessionRefused } from '#modules/auth/server/domain/session/session-refusal.ts'
import type { AuthUser, Session, SessionId } from '#modules/auth/server/domain/session/session.types.ts'

/** O que uma ação precisa para chamar o core-api. Fica no servidor. */
export type SessionAccess = Readonly<{ accessToken: string; userId: string }>

/** Por que não há acesso: a sessão acabou, ou não deu para saber agora. */
export type SessionAccessError = 'unauthorized' | 'connectivity'

/** Situação de quem usa a tela. `unavailable` quer dizer que a sessão pode continuar valendo. */
export type CurrentSession =
  | Readonly<{ status: 'signed-in'; user: Readonly<{ userId: string; permissions: string[] }> }>
  | Readonly<{ status: 'signed-out' }>
  | Readonly<{ status: 'unavailable' }>

type AccessDeps = Readonly<{
  resolveSession: (sessionId: SessionId) => Promise<Result<Session, AuthError>>
  onSessionEnded: () => void
}>

type CurrentSessionDeps = AccessDeps &
  Readonly<{ getMe: (accessToken: string) => Promise<Result<AuthUser, AuthError>> }>

/**
 * Monta a obtenção do acesso de uma ação, com a renovação silenciosa quando ele venceu.
 *
 * @param deps - Resolução da sessão e o que fazer quando ela acabou.
 * @returns Função que recebe o id do cookie e devolve o acesso.
 */
export const createGetSessionAccess =
  (deps: AccessDeps) =>
  async (sessionId: SessionId | undefined): Promise<Result<SessionAccess, SessionAccessError>> => {
    if (sessionId === undefined) return err('unauthorized')
    const session = await deps.resolveSession(sessionId)
    if (session.ok) {
      return ok({ accessToken: session.value.accessToken, userId: session.value.userId })
    }
    if (!isSessionRefused(session.error)) return err('connectivity')
    deps.onSessionEnded()
    return err('unauthorized')
  }

/**
 * Monta a consulta de quem usa a tela, com as permissões.
 *
 * @param deps - Resolução da sessão, consulta do usuário e o que fazer quando a sessão acabou.
 * @returns Função que recebe o id do cookie e devolve a situação.
 */
export const createGetCurrentSession =
  (deps: CurrentSessionDeps) =>
  async (sessionId: SessionId | undefined): Promise<CurrentSession> => {
    const access = await createGetSessionAccess(deps)(sessionId)
    if (isErr(access)) {
      return { status: access.error === 'unauthorized' ? 'signed-out' : 'unavailable' }
    }
    const me = await deps.getMe(access.value.accessToken)
    if (me.ok) {
      return {
        status: 'signed-in',
        user: { userId: me.value.userId, permissions: [...me.value.permissions] },
      }
    }
    if (!isSessionRefused(me.error)) return { status: 'unavailable' }
    deps.onSessionEnded()
    return { status: 'signed-out' }
  }
