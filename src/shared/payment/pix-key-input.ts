import { maskTelephone, unmaskTelephone } from '#shared/contact/telephone-input.ts'
import { maskCnpj, maskCpf, unmaskCnpj } from '#shared/document/cnpj.ts'

import type { PixKey, PixKeyType } from './pix-key.ts'

type KeyMask = Readonly<{
  fits: (key: string) => boolean
  show: (key: string) => string
  read: (text: string) => string
}>

const CPF_LENGTH = 11
const CNPJ_LENGTH = 14

const PUNCTUATION = /[.\-/\s]/g
const ONLY_DIGITS = /^\d*$/
const ONLY_ALPHANUMERICS = /^[0-9A-Za-z]*$/
const TELEPHONE_CHARACTERS = /^\+?[0-9 ().-]*$/

const fitsDocument =
  (characters: RegExp, length: number) =>
  (key: string): boolean => {
    const content = key.replace(PUNCTUATION, '')
    return characters.test(content) && content.length <= length
  }

const FREE_TEXT: KeyMask = { fits: () => true, show: (key) => key, read: (text) => text }

/** Máscara de cada tipo de chave. `fits` reconhece a chave que a máscara mostra sem perder nada. */
const MASKS: Readonly<Record<PixKeyType, KeyMask>> = {
  cpf: {
    fits: fitsDocument(ONLY_DIGITS, CPF_LENGTH),
    show: maskCpf,
    read: (text) => text.replace(/\D/g, '').slice(0, CPF_LENGTH),
  },
  cnpj: { fits: fitsDocument(ONLY_ALPHANUMERICS, CNPJ_LENGTH), show: maskCnpj, read: unmaskCnpj },
  phone: { fits: (key) => TELEPHONE_CHARACTERS.test(key), show: maskTelephone, read: unmaskTelephone },
  email: FREE_TEXT,
  'random-key': FREE_TEXT,
}

/**
 * Formata uma chave Pix para exibição, mesmo incompleta.
 *
 * @param pixKey - Chave gravada ou em preenchimento.
 * @returns A chave com a máscara do seu tipo, ou o texto original quando a máscara esconderia parte dele.
 */
export const maskPixKey = ({ keyType, key }: PixKey): string => {
  const mask = MASKS[keyType]
  return mask.fits(key) ? mask.show(key) : key
}

/**
 * Extrai do campo com máscara a chave Pix a guardar no formulário.
 *
 * @param keyType - Tipo escolhido.
 * @param text - Texto do campo, digitado ou colado.
 * @returns A chave sem a máscara. E-mail e chave aleatória ficam como foram digitados.
 */
export const unmaskPixKey = (keyType: PixKeyType, text: string): string => MASKS[keyType].read(text)
