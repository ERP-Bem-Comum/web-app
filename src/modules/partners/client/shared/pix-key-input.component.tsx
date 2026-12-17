import type { ReactNode } from 'react'

import { maskPixKey, unmaskPixKey } from '#shared/payment/pix-key-input.ts'
import type { PixKeyType } from '#shared/payment/pix-key.ts'
import { controlError, input } from '#shared/ui/brand/brand-form.css.ts'

const INPUT_MODES: Readonly<Partial<Record<PixKeyType, 'numeric' | 'tel'>>> = { cpf: 'numeric', phone: 'tel' }

/** Propriedades do {@link PixKeyInput}. */
export type PixKeyInputProps = Readonly<{
  id: string
  keyType: PixKeyType
  value: string
  invalid: boolean
  disabled?: boolean
  onChange: (key: string) => void
}>

/** Campo da chave Pix, com a máscara do tipo escolhido. Emite a chave sem a máscara. */
export function PixKeyInput(props: PixKeyInputProps): ReactNode {
  const { id, keyType, value, invalid, disabled = false, onChange } = props
  return (
    <input
      id={id}
      className={`${input} ${invalid ? controlError : ''}`}
      value={maskPixKey({ keyType, key: value })}
      disabled={disabled}
      inputMode={INPUT_MODES[keyType]}
      onChange={(e) => {
        onChange(unmaskPixKey(keyType, e.target.value))
      }}
    />
  )
}
