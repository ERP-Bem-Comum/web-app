/**
 * PartnersError — erro do módulo partners propagado pelo BFF (string union; espelha o `PartnersError`
 * do server). Vive num arquivo NEUTRO da camada `client/data` para ser compartilhado por todos os
 * repositories do módulo (supplier, financier, …) sem que um vertical importe o outro (boundary §I).
 * A UI nunca olha status HTTP — trata só a tag i18n derivada via `partnersErrorTag` (§V).
 */
export type PartnersError =
  | 'not-found'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'connectivity'
  | 'server'
  | 'collaborator-import-malformed'
  | 'invalid-registration-transition'
  | 'deactivation-reason-required'
  /** RG, nascimento ou raça já gravados (409, core-api#1070). */
  | 'collaborator-personal-data-immutable'
  /** Link de convite inválido, expirado ou usado (404). */
  | 'autocadastro-invalid'
  /** CPF não confere com o do convite (400); o formulário é preservado. */
  | 'autocadastro-cpf-mismatch'
  | 'invalid-service-category'
  /** Não é CPF nem CNPJ válido (422, #1022). */
  | 'invalid-supplier-document'
  /** CPF ou CNPJ já cadastrado (409, #1022). */
  | 'supplier-document-duplicate'
  | 'act-number-duplicate'
  | 'invalid-cnpj'
  | 'invalid-act-period'
  | 'act-payment-target-required'
  | 'invalid-pix-key'
  | 'invalid-state'
  | 'invalid-ibge-code'

/** Forma do retorno RPC das server fns do módulo (`{ ok, data } | { ok, error }`). */
export type FnResult<T> = Readonly<{ ok: true; data: T }> | Readonly<{ ok: false; error: PartnersError }>
