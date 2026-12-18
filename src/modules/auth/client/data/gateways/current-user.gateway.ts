import { getCurrentSessionFn } from '#modules/auth/server/adapters/server-fns/get-current-session.server-fn.ts'
import type { CurrentUser } from '#modules/auth/client/data/model/auth.model.ts'
import { QueryError } from '#shared/http/query-error.ts'

/**
 * Consulta quem está conectado.
 *
 * @returns O usuário, ou `null` quando ninguém está conectado.
 * @throws {QueryError} Quando não dá para saber agora. A consulta mantém o último usuário conhecido.
 */
export const fetchCurrentUser = async (): Promise<CurrentUser | null> => {
  const session = await getCurrentSessionFn()
  switch (session.status) {
    case 'signed-in':
      return session.user
    case 'signed-out':
      return null
    case 'unavailable':
      throw new QueryError({ kind: 'connectivity' })
    default: {
      const exhaustive: never = session
      return exhaustive
    }
  }
}
