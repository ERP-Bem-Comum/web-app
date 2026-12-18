import type { Brand } from '#shared/primitives/brand.ts'
import { err, ok, type Result } from '#shared/primitives/result.ts'

/** Celular validado: 11 dígitos nacionais. */
export type MobileTelephone = Brand<string, 'MobileTelephone'>

/** Telefone validado, celular ou fixo: só os dígitos nacionais, sem o 55 do país. */
export type Telephone = Brand<string, 'MobileTelephone' | 'LandlineTelephone'>

/** Motivos da recusa de um telefone, com os mesmos códigos do core-api. */
export const TELEPHONE_ERRORS = [
  'telephone-invalid-character',
  'telephone-empty',
  'telephone-unsupported-country-code',
  'telephone-invalid-length',
  'telephone-unknown-area-code',
  'telephone-invalid-mobile',
  'telephone-invalid-landline',
] as const

/** Motivo da recusa de um telefone. */
export type TelephoneError = (typeof TELEPHONE_ERRORS)[number]

/**
 * Diz se um código de erro é motivo de recusa de telefone.
 *
 * @param code - Código de erro, ausente quando a resposta não trouxe nenhum.
 * @returns `true` para os códigos `telephone-*` do core-api.
 */
export const isTelephoneError = (code: string | undefined): code is TelephoneError =>
  TELEPHONE_ERRORS.some((known) => known === code)

type Candidate = Readonly<{ text: string; digits: string; national: string }>

type Guard = Readonly<{ error: TelephoneError; accepts: (candidate: Candidate) => boolean }>

/** Código do Brasil. */
export const COUNTRY_CODE = '55'

/** Dígitos nacionais de um telefone fixo. */
export const LANDLINE_LENGTH = 10

/** Dígitos nacionais de um celular. */
export const MOBILE_LENGTH = 11

const ALLOWED_CHARACTERS = /^\+?[0-9 ().-]*$/
const MOBILE_START = /^\d{2}[7-9]/
const LANDLINE_START = /^\d{2}[2-6]/

/** Os 67 códigos nacionais atribuídos pela Anatel. */
const AREA_CODE = /^(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])/

const isInternational = (text: string): boolean => text.startsWith('+')

const isNationalLength = (length: number): boolean => length === LANDLINE_LENGTH || length === MOBILE_LENGTH

/**
 * Diz se o telefone começa com `(55)`. Entre parênteses, 55 é o DDD de Santa Maria (RS), e não o código
 * do Brasil.
 *
 * @param text - Telefone com ou sem máscara.
 * @returns `true` quando o 55 está entre parênteses no começo.
 */
export const startsWithAreaCode55 = (text: string): boolean => /^\D*\(\s*55\s*\)/.test(text)

const hasCountryCode = (text: string, digits: string): boolean =>
  digits.startsWith(COUNTRY_CODE) &&
  (isInternational(text) ||
    (!startsWithAreaCode55(text) && isNationalLength(digits.length - COUNTRY_CODE.length)))

const candidateFrom = (raw: string): Candidate => {
  const text = raw.trim()
  const digits = text.replace(/\D/g, '')
  const national = hasCountryCode(text, digits) ? digits.slice(COUNTRY_CODE.length) : digits
  return { text, digits, national }
}

/** Regras na ordem do core-api: a primeira violada decide o motivo. */
const GUARDS: readonly Guard[] = [
  { error: 'telephone-invalid-character', accepts: ({ text }) => ALLOWED_CHARACTERS.test(text) },
  { error: 'telephone-empty', accepts: ({ digits }) => digits !== '' },
  {
    error: 'telephone-unsupported-country-code',
    accepts: ({ text, digits }) => !isInternational(text) || digits.startsWith(COUNTRY_CODE),
  },
  { error: 'telephone-invalid-length', accepts: ({ national }) => isNationalLength(national.length) },
  { error: 'telephone-unknown-area-code', accepts: ({ national }) => AREA_CODE.test(national) },
  {
    error: 'telephone-invalid-mobile',
    accepts: ({ national }) => national.length !== MOBILE_LENGTH || MOBILE_START.test(national),
  },
  {
    error: 'telephone-invalid-landline',
    accepts: ({ national }) => national.length !== LANDLINE_LENGTH || LANDLINE_START.test(national),
  },
]

/**
 * Valida e normaliza um telefone brasileiro.
 *
 * @param raw - Texto digitado, com ou sem máscara e com ou sem o 55 do país.
 * @returns O telefone só com os dígitos nacionais, ou o motivo da primeira regra violada.
 */
export const parseTelephone = (raw: string): Result<Telephone, TelephoneError> => {
  const candidate = candidateFrom(raw)
  const violated = GUARDS.find((guard) => !guard.accepts(candidate))
  return violated === undefined ? ok(candidate.national as Telephone) : err(violated.error)
}

/**
 * Diz se o telefone é celular.
 *
 * @param telephone - Telefone validado.
 * @returns `true` para celular, `false` para fixo.
 */
export const isMobileTelephone = (telephone: Telephone): telephone is MobileTelephone =>
  telephone.length === MOBILE_LENGTH

/**
 * Formata o telefone em E.164, a forma da chave Pix.
 *
 * @param telephone - Telefone validado.
 * @returns `+55` seguido dos dígitos nacionais.
 */
export const toE164 = (telephone: Telephone): string => `+${COUNTRY_CODE}${telephone}`
