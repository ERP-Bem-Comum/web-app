/**
 * CNPJ VO (branded) — estado inválido irrepresentável (§IV). Smart constructor retorna `Result`.
 * Aceita CNPJ alfanumérico (Serpro/2026): 12 posições `[0-9A-Z]` + 2 dígitos verificadores `[0-9]`.
 * Formato e DV vêm do helper compartilhado. O core-api permanece como árbitro final.
 */
import type { Brand } from '#shared/primitives/brand.ts'
import { ok, err, type Result } from '#shared/primitives/result.ts'
import { normalizeCnpj, isValidCnpj } from '#shared/document/cnpj.ts'

export type CNPJ = Brand<string, 'CNPJ'>
export type CNPJError = 'empty' | 'invalid-length' | 'invalid-check-digit'

export const CNPJ = (raw: string): Result<CNPJ, CNPJError> => {
  const value = normalizeCnpj(raw)
  if (value === '') return err('empty')
  if (value.length !== 14) return err('invalid-length')
  if (!isValidCnpj(value)) return err('invalid-check-digit')
  // Cast permitido só dentro do smart constructor (§IV).
  return ok(value as CNPJ)
}
