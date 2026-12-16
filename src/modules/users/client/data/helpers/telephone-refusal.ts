import type { UsersError } from '#modules/users/client/data/repository/users-error.ts'
import { isTelephoneError, parseTelephone, type TelephoneError } from '#shared/contact/telephone.ts'
import { isErr, isOk, type Result } from '#shared/primitives/result.ts'

/** Resultado do último envio de um cadastro de usuário. */
type Submission = Readonly<{
  isPending: boolean
  data: Result<unknown, UsersError> | undefined
}>

/** Telefone que o servidor recusou, com o motivo. */
export type RefusedTelephone = Readonly<{ telephone: string; reason: TelephoneError }>

/**
 * Diz qual telefone o servidor recusou no último envio.
 *
 * @param submission - Estado do envio.
 * @param sent - Telefone enviado, ausente quando ainda não houve envio.
 * @returns O telefone e o motivo, ou `null` quando o envio não terminou nessa recusa.
 */
export const refusedTelephone = (
  { isPending, data }: Submission,
  sent: string | undefined,
): RefusedTelephone | null => {
  if (isPending || sent === undefined || data === undefined || !isErr(data)) return null
  return isTelephoneError(data.error) ? { telephone: sent, reason: data.error } : null
}

/**
 * Escolhe o motivo a mostrar no campo. A recusa do servidor vale enquanto o campo tiver o telefone
 * recusado, e o motivo encontrado pela tela tem precedência.
 *
 * @param local - Motivo encontrado pela tela no último envio.
 * @param informed - Telefone que está no campo.
 * @param refused - Telefone recusado pelo servidor.
 * @returns O motivo, ou `null` quando não há recusa.
 */
export const telephoneFeedback = (
  local: TelephoneError | null,
  informed: string,
  refused: RefusedTelephone | null,
): TelephoneError | null => {
  if (local !== null || refused === null) return local
  const current = parseTelephone(informed)
  return isOk(current) && current.value === refused.telephone ? refused.reason : null
}
