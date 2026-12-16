import { parseTelephone, type TelephoneError } from '#shared/contact/telephone.ts'
import { isErr } from '#shared/primitives/result.ts'

/**
 * Diz por que o telefone gravado de um usuário não é mais aceito.
 *
 * @param telephone - Telefone como o core-api o devolveu, vazio quando não há.
 * @returns O motivo, ou `null` quando o telefone é aceito ou não existe.
 */
export const storedTelephoneIssue = (telephone: string): TelephoneError | null => {
  if (telephone === '') return null
  const parsed = parseTelephone(telephone)
  return isErr(parsed) ? parsed.error : null
}
