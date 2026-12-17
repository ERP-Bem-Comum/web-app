import {
  COUNTRY_CODE,
  isMobileTelephone,
  LANDLINE_LENGTH,
  MOBILE_LENGTH,
  parseTelephone,
  startsWithAreaCode55,
} from './telephone.ts'

const AREA_CODE_LENGTH = 2

/** Maior número internacional, sem o `+` (E.164). */
const INTERNATIONAL_LENGTH = 15

const STARTS_WITH_PLUS = /^\D*\+/

/** Começo de um celular do DDD 55, com o nono dígito. */
const MOBILE_OF_AREA_CODE_55 = '559'

/**
 * Diz se o 55 digitado primeiro, que a máscara mostra como DDD, é o código do Brasil. O resto precisa ser
 * um telefone completo, e o de um fixo não pode se confundir com um celular do DDD 55 com dígito a mais.
 */
const isTypedCountryCode = (digits: string, national: string): boolean => {
  const telephone = parseTelephone(national)
  return telephone.ok && (isMobileTelephone(telephone.value) || !digits.startsWith(MOBILE_OF_AREA_CODE_55))
}

/** Número sem pontuação. Só o de outro país, ou com o código ainda incompleto, conserva o `+`. */
const significant = (text: string): string => {
  const digits = text.replace(/\D/g, '')
  const national = digits.startsWith(COUNTRY_CODE) ? digits.slice(COUNTRY_CODE.length) : digits
  if (STARTS_WITH_PLUS.test(text)) {
    return digits.startsWith(COUNTRY_CODE) && national !== '' ? national : `+${digits}`
  }
  if (startsWithAreaCode55(text)) return isTypedCountryCode(digits, national) ? national : digits
  return national.length === MOBILE_LENGTH || national.length === LANDLINE_LENGTH ? national : digits
}

/**
 * Extrai de um campo com máscara o telefone a guardar.
 *
 * @param text - Texto do campo, digitado ou colado.
 * @returns Os dígitos nacionais, sem o 55 do país. Número de outro país fica como `+` e dígitos, e o que
 * começa com 55 e tem dígitos demais fica como `(55)` e dígitos, para que a validação os reconheça.
 */
export const unmaskTelephone = (text: string): string => {
  const number = significant(text)
  if (number.startsWith('+')) return number.slice(0, INTERNATIONAL_LENGTH + 1)
  if (number.startsWith(COUNTRY_CODE) && number.length > MOBILE_LENGTH) {
    return `(${COUNTRY_CODE})${number.slice(COUNTRY_CODE.length, INTERNATIONAL_LENGTH)}`
  }
  return number.slice(0, MOBILE_LENGTH)
}

/**
 * Formata um telefone para exibição, mesmo incompleto.
 *
 * @param telephone - Telefone guardado ou já formatado.
 * @returns `(85) 99999-9999`, `(85) 3222-1111` ou, para outro país, `+` e dígitos.
 */
export const maskTelephone = (telephone: string): string => {
  const number = significant(telephone)
  if (number === '' || number.startsWith('+')) return number
  if (number.length <= AREA_CODE_LENGTH) return `(${number}`
  const areaCode = number.slice(0, AREA_CODE_LENGTH)
  const subscriber = number.slice(AREA_CODE_LENGTH)
  const prefixLength = number.length > LANDLINE_LENGTH ? 5 : 4
  if (subscriber.length <= 4) return `(${areaCode}) ${subscriber}`
  return `(${areaCode}) ${subscriber.slice(0, prefixLength)}-${subscriber.slice(prefixLength)}`
}
