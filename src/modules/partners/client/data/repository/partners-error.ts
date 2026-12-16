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
  | 'collaborator-personal-data-immutable' // core-api#1070 — RG/nascimento/raça já gravados (409)
  | 'autocadastro-invalid' // #040 — token do link inválido/expirado/usado (404)
  | 'autocadastro-cpf-mismatch' // #040 — CPF não confere (400) — form preservado
  | 'invalid-service-category'
  | 'invalid-supplier-document' // #1022 — não é CPF nem CNPJ válido (422)
  | 'supplier-document-duplicate' // #1022 — CPF/CNPJ já cadastrado (409)
  | 'act-number-duplicate'
  | 'invalid-cnpj'
  | 'invalid-act-period'
  | 'act-payment-target-required'
  | 'invalid-pix-key'
  | 'invalid-state'
  | 'invalid-ibge-code'

/** Forma do retorno RPC das server fns do módulo (`{ ok, data } | { ok, error }`). */
export type FnResult<T> = Readonly<{ ok: true; data: T }> | Readonly<{ ok: false; error: PartnersError }>
