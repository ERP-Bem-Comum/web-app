import { flushSync } from 'react-dom'

/**
 * Leva o foco a um campo, e com ele a rolagem da página.
 *
 * @param fieldId - Atributo `id` do campo.
 * @param unlock - Ação que habilita o campo, aplicada na tela antes do foco.
 */
export const focusField = (fieldId: string, unlock?: () => void): void => {
  if (unlock !== undefined) flushSync(unlock)
  document.getElementById(fieldId)?.focus()
}
