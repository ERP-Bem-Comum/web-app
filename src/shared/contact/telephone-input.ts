import { COUNTRY_CODE, LANDLINE_LENGTH, MOBILE_LENGTH } from './telephone.ts'

const AREA_CODE_LENGTH = 2

/** Maior número internacional, sem o `+` (E.164). */
const INTERNATIONAL_LENGTH = 15

const STARTS_WITH_PLUS = /^\D*\+/

/** `(55)` entre parênteses é o DDD de Santa Maria (RS), e não o código do Brasil. */
const STARTS_WITH_AREA_CODE_55 = /^\D*\(\s*55\s*\)/

/** Número sem pontuação. Só o de outro país, ou com o código ainda incompleto, conserva o `+`. */
const significant = (text: string): string => {
  const digits = text.replace(/\D/g, '')
  const national = digits.startsWith(COUNTRY_CODE) ? digits.slice(COUNTRY_CODE.length) : digits
  if (STARTS_WITH_PLUS.test(text)) {
    return digits.startsWith(COUNTRY_CODE) && national !== '' ? national : `+${digits}`
  }
  const isAreaCode = national.length === LANDLINE_LENGTH && STARTS_WITH_AREA_CODE_55.test(text)
  const isCountryCode = national.length === MOBILE_LENGTH || national.length === LANDLINE_LENGTH
  return isCountryCode && !isAreaCode ? national : digits
}

/**
 * Extrai de um campo com máscara o telefone a guardar.
 *
 * @param text - Texto do campo, digitado ou colado.
 * @returns Os dígitos nacionais, sem o 55 do país. Número de outro país fica como `+` e dígitos, para
 * que a validação o reconheça.
 */
export const unmaskTelephone = (text: string): string => {
  const number = significant(text)
  return number.slice(0, number.startsWith('+') ? INTERNATIONAL_LENGTH + 1 : MOBILE_LENGTH)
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
