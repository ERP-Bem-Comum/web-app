import { useCallback, useState } from 'react'

import {
  telephoneFeedback,
  type RefusedTelephone,
} from '#modules/users/client/data/helpers/telephone-refusal.ts'
import type { UpdateMeInput } from '#modules/users/client/data/model/user.model.ts'
import { parseTelephone, type TelephoneError } from '#shared/contact/telephone.ts'
import { isErr } from '#shared/primitives/result.ts'

/** Reexportado para a view, que não pode importar `client/data`. */
export type { RefusedTelephone }

const LIKELY_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Estado e ações do formulário "Editar Perfil". */
export type EditProfileController = Readonly<{
  state: UpdateMeInput
  /** Motivo da recusa do telefone no último envio. */
  telephoneError: TelephoneError | null
  /** Nome e e-mail preenchidos. O telefone é conferido ao salvar, para mostrar o motivo da recusa. */
  isComplete: boolean
  setField: (key: keyof UpdateMeInput, value: string) => void
  reset: (values: UpdateMeInput) => void
  submit: () => void
}>

/**
 * Guarda o que a pessoa preenche em "Editar Perfil" e valida o telefone ao salvar.
 *
 * @param opts - Valores iniciais, telefone recusado pelo servidor e ação de salvar.
 * @returns O estado do formulário e as ações da tela.
 */
export function useEditProfileController(
  opts: Readonly<{
    initial: UpdateMeInput
    refusedTelephone: RefusedTelephone | null
    onSave: (input: UpdateMeInput) => void
  }>,
): EditProfileController {
  const [state, setState] = useState<UpdateMeInput>(opts.initial)
  const [telephoneError, setTelephoneError] = useState<TelephoneError | null>(null)

  const reset = useCallback((values: UpdateMeInput) => {
    setState(values)
    setTelephoneError(null)
  }, [])

  return {
    state,
    telephoneError: telephoneFeedback(telephoneError, state.telephone, opts.refusedTelephone),
    isComplete: state.name.trim() !== '' && LIKELY_EMAIL.test(state.email.trim()),
    setField: (key, value) => {
      setState((current) => ({ ...current, [key]: value }))
    },
    reset,
    submit: () => {
      const telephone = parseTelephone(state.telephone)
      setTelephoneError(isErr(telephone) ? telephone.error : null)
      if (isErr(telephone)) return
      opts.onSave({ name: state.name.trim(), email: state.email.trim(), telephone: telephone.value })
    },
  }
}
