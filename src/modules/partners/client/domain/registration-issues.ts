import { parseNewPixKey, parsePixKey, type PixKeyError, type StoredPixKey } from '#shared/payment/pix-key.ts'
import { isErr } from '#shared/primitives/result.ts'

/**
 * Nível de uma pendência. Na obrigatória, o core-api recusaria o dado gravado, e o cadastro só é
 * salvo com a correção. Na recomendada, só a conferência da tela recusa, e salvar é permitido.
 */
export type RegistrationIssueLevel = 'required' | 'recommended'

/** Informação já cadastrada que precisa de correção. */
export type RegistrationIssue = Readonly<{
  field: 'pix-key'
  level: RegistrationIssueLevel
  reason: PixKeyError
}>

const pixKeyIssue = (level: RegistrationIssueLevel, reason: PixKeyError): RegistrationIssue => ({
  field: 'pix-key',
  level,
  reason,
})

/**
 * Diz quais informações gravadas de um cadastro precisam de correção.
 *
 * @param registration - Cadastro como o core-api o devolveu.
 * @returns As pendências, ou uma lista vazia quando não há nenhuma.
 */
export const registrationIssues = ({
  pixKey,
}: Readonly<{ pixKey: StoredPixKey | null }>): readonly RegistrationIssue[] => {
  if (pixKey === null) return []
  const accepted = parsePixKey(pixKey)
  if (isErr(accepted)) return [pixKeyIssue('required', accepted.error)]
  if (pixKey.needsCorrection) return [pixKeyIssue('required', 'invalid-pix-key')]
  const checked = parseNewPixKey(pixKey)
  return isErr(checked) ? [pixKeyIssue('recommended', checked.error)] : []
}
