import { maskTelephone, unmaskTelephone } from '#shared/contact/telephone-input.ts'
import { maskCnpj, maskCpf, maskCpfCnpj, unmaskCnpj } from '#shared/document/cnpj.ts'

/** Formatos de exibição de um campo de texto. O valor guardado é sempre o cru. */
export type InputMask = 'cpf' | 'cnpj' | 'cpf-cnpj' | 'phone' | 'agency'

const onlyDigits = (value: string): string => value.replace(/\D/g, '')

/** Agência bancária: 4 dígitos + DV opcional (5º dígito). Ex.: "1234" ou "1234-5". */
function maskAgency(d: string): string {
  const x = d.slice(0, 5)
  return x.length > 4 ? `${x.slice(0, 4)}-${x.slice(4, 5)}` : x.slice(0, 4)
}

/**
 * Valor cru que o campo emite e o formulário guarda.
 *
 * @param value - Texto do campo.
 * @param mask - Máscara do campo.
 * @returns CNPJ em alfanumérico maiúsculo, telefone nacional ou com `+` de outro país, e só dígitos nos
 * demais casos.
 */
export function unmask(value: string, mask?: InputMask): string {
  switch (mask) {
    case 'cnpj':
    case 'cpf-cnpj':
      return unmaskCnpj(value)
    case 'phone':
      return unmaskTelephone(value)
    case 'cpf':
    case 'agency':
    case undefined:
      return onlyDigits(value)
  }
}

/** Valor mascarado para exibição, a partir de qualquer entrada (cru ou já mascarado). */
export function formatMask(mask: InputMask, value: string): string {
  switch (mask) {
    case 'cpf':
      return maskCpf(value)
    case 'cnpj':
      return maskCnpj(value)
    case 'cpf-cnpj':
      return maskCpfCnpj(value)
    case 'phone':
      return maskTelephone(value)
    case 'agency':
      return maskAgency(onlyDigits(value))
    default: {
      const _exhaustive: never = mask
      return _exhaustive
    }
  }
}

/**
 * Teclado do celular adequado à máscara.
 *
 * @param mask - Máscara do campo.
 * @returns `tel` para telefone, que aceita o `+`; nenhum para CNPJ, que tem letras; `numeric` nos demais.
 */
export function inputModeFor(mask: InputMask): 'numeric' | 'tel' | undefined {
  switch (mask) {
    case 'phone':
      return 'tel'
    case 'cnpj':
    case 'cpf-cnpj':
      return undefined
    case 'cpf':
    case 'agency':
      return 'numeric'
  }
}
