import type { PartnersError } from '#modules/partners/client/data/repository/partners-error.ts'
import { isSamePixKey, revisePixKey, type PixKey, type PixKeyError } from '#shared/payment/pix-key.ts'
import { isErr, type Result } from '#shared/primitives/result.ts'

/** Resultado do último envio de um cadastro. */
type Submission = Readonly<{
  isPending: boolean
  data: Result<unknown, PartnersError> | undefined
}>

/** Erros de um formulário, com o motivo da recusa da chave Pix. */
export type PixKeyFeedback = Readonly<{
  errors: Readonly<Record<string, boolean>>
  pixKeyError: PixKeyError | null
}>

/**
 * Diz qual chave Pix o servidor recusou no último envio.
 *
 * @param submission - Estado do envio.
 * @param sent - Chave enviada, ausente quando ainda não houve envio.
 * @returns A chave recusada, ou `null` quando o envio não terminou nessa recusa.
 */
export const refusedPixKey = (
  { isPending, data }: Submission,
  sent: PixKey | null | undefined,
): PixKey | null => {
  const refused = !isPending && data !== undefined && isErr(data) && data.error === 'invalid-pix-key'
  return refused ? (sent ?? null) : null
}

/**
 * Soma a recusa do servidor aos erros que a tela encontrou. A recusa vale enquanto o campo tiver a
 * chave recusada, e o motivo encontrado pela tela tem precedência.
 *
 * @param local - Erros da última validação na tela.
 * @param keys - Chave do campo, chave gravada e chave recusada pelo servidor.
 * @returns Os erros que o formulário deve mostrar.
 */
export const pixKeyFeedback = (
  local: PixKeyFeedback,
  { informed, stored, refused }: Readonly<Record<'informed' | 'stored' | 'refused', PixKey | null>>,
): PixKeyFeedback => {
  if (refused === null || local.pixKeyError !== null) return local
  const current = revisePixKey(informed, stored)
  if (isErr(current) || current.value === null || !isSamePixKey(current.value, refused)) return local
  return { errors: { ...local.errors, 'pixKey.key': true }, pixKeyError: 'invalid-pix-key' }
}
