import type { AuthError } from '#modules/auth/server/domain/errors/auth.errors.ts'

/**
 * Diz se o erro prova que a sessão não vale mais. Falha passageira não prova nada, e encerrar a sessão por
 * causa dela desconecta quem ainda está conectado.
 *
 * @param error - Erro ao renovar a sessão ou ao consultar o usuário.
 * @returns `true` quando o core-api, ou o armazenamento de sessões, recusou a sessão.
 */
export const isSessionRefused = (error: AuthError): boolean => {
  switch (error) {
    case 'rate-limited':
    case 'connectivity':
    case 'server':
      return false
    case 'invalid-credentials':
    case 'user-disabled':
    case 'refresh-not-found':
    case 'refresh-revoked':
    case 'refresh-rotated':
    case 'refresh-expired':
    case 'unauthorized':
    case 'reset-token-invalid':
    case 'session-not-found':
      return true
    default: {
      const exhaustive: never = error
      return exhaustive
    }
  }
}
