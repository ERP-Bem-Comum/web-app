import { parseTelephone, isMobileTelephone, toE164, type TelephoneError } from '#shared/contact/telephone.ts'
import { isValidCnpj, normalizeCnpj } from '#shared/document/cnpj.ts'
import { isValidCpf } from '#shared/document/cpf.ts'
import { err, isErr, ok, type Result } from '#shared/primitives/result.ts'

/** Tipos de chave Pix aceitos pelo core-api, na ordem em que a tela os oferece. */
export const PIX_KEY_TYPES = ['cpf', 'cnpj', 'email', 'phone', 'random-key'] as const

/** Tipo de chave Pix. */
export type PixKeyType = (typeof PIX_KEY_TYPES)[number]

/** Chave Pix com o seu tipo. */
export type PixKey = Readonly<{ keyType: PixKeyType; key: string }>

/** Chave Pix gravada, com o aviso do core-api de que o usuário precisa corrigi-la. */
export type StoredPixKey = PixKey & Readonly<{ needsCorrection: boolean }>

/** Motivo da recusa de uma chave Pix, com os códigos do core-api. */
export type PixKeyError =
  TelephoneError | 'invalid-cpf' | 'invalid-cnpj' | 'email-invalid-format' | 'invalid-pix-key'

type KeyRule = (key: string) => Result<string, PixKeyError>

const MAX_LENGTH = 99
const PRINTABLE_ASCII = /^[\x20-\x7E]+$/
const DOCUMENT_PUNCTUATION = /[.\-/\s]/g
const ELEVEN_DIGITS = /^\d{11}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const mobileInE164: KeyRule = (key) => {
  const telephone = parseTelephone(key)
  if (isErr(telephone)) return telephone
  return isMobileTelephone(telephone.value) ? ok(toE164(telephone.value)) : err('invalid-pix-key')
}

/** Conferência da chave conforme o tipo, além do que o core-api exige. */
const TYPE_RULES: Readonly<Record<PixKeyType, KeyRule>> = {
  cpf: (key) => {
    const digits = key.replace(DOCUMENT_PUNCTUATION, '')
    return ELEVEN_DIGITS.test(digits) && isValidCpf(digits) ? ok(digits) : err('invalid-cpf')
  },
  cnpj: (key) => (isValidCnpj(key) ? ok(normalizeCnpj(key)) : err('invalid-cnpj')),
  email: (key) => (EMAIL.test(key) ? ok(key) : err('email-invalid-format')),
  phone: ok,
  'random-key': (key) => (UUID.test(key) ? ok(key) : err('invalid-pix-key')),
}

/**
 * Compara duas chaves Pix pelo tipo e pelo texto, sem contar espaço nas pontas.
 *
 * @param a - Uma das chaves.
 * @param b - A outra chave.
 * @returns `true` quando são a mesma chave.
 */
export const isSamePixKey = (a: PixKey, b: PixKey): boolean =>
  a.keyType === b.keyType && a.key.trim() === b.key.trim()

/**
 * Diz se o texto é um tipo de chave Pix.
 *
 * @param value - Texto recebido, como o valor de um campo de seleção.
 * @returns `true` quando é um dos {@link PIX_KEY_TYPES}.
 */
export const isPixKeyType = (value: string): value is PixKeyType =>
  (PIX_KEY_TYPES as readonly string[]).includes(value)

/**
 * Valida a chave Pix com a regra do core-api: a de telefone é celular, e toda chave tem até 99
 * caracteres ASCII imprimíveis.
 *
 * @param informed - Chave informada.
 * @returns A chave sem espaço nas pontas, a de telefone em E.164, ou o motivo da recusa.
 */
export const parsePixKey = ({ keyType, key }: PixKey): Result<PixKey, PixKeyError> => {
  const text = key.trim()
  if (text === '') return err('invalid-pix-key')
  const stored = keyType === 'phone' ? mobileInE164(text) : ok(text)
  if (isErr(stored)) return stored
  return stored.value.length <= MAX_LENGTH && PRINTABLE_ASCII.test(stored.value)
    ? ok({ keyType, key: stored.value })
    : err('invalid-pix-key')
}

/**
 * Valida uma chave Pix nova: a regra do core-api e a conferência do conteúdo com o tipo.
 *
 * @param informed - Chave informada.
 * @returns A chave normalizada, a de CPF e a de CNPJ sem pontuação, ou o motivo da recusa.
 */
export const parseNewPixKey = (informed: PixKey): Result<PixKey, PixKeyError> => {
  const parsed = parsePixKey(informed)
  if (isErr(parsed)) return parsed
  const { keyType, key } = parsed.value
  const checked = TYPE_RULES[keyType](key)
  return isErr(checked) ? checked : ok({ keyType, key: checked.value })
}

/**
 * Valida a chave Pix de um cadastro em edição. A chave mantida segue só a regra do core-api; a nova
 * ou alterada segue também a conferência com o tipo.
 *
 * @param informed - Chave preenchida no formulário, ou `null` quando o campo está vazio.
 * @param stored - Chave gravada no cadastro, ou `null` quando não há.
 * @returns A chave pronta para gravar, `null` quando nenhuma foi preenchida, ou o motivo da recusa.
 */
export const revisePixKey = (
  informed: PixKey | null,
  stored: PixKey | null,
): Result<PixKey | null, PixKeyError> => {
  if (informed === null) return ok(null)
  return stored !== null && isSamePixKey(informed, stored) ? parsePixKey(informed) : parseNewPixKey(informed)
}
