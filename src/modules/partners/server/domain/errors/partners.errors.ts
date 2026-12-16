/**
 * PartnersError — união discriminada (string-literal kebab-case EN) das falhas do módulo partners.
 * Slugs alinhados aos contratos do core-api (`/api/v1`) + locais. Mapeados para AppError/tags i18n na
 * borda do client (ver `client/data/helpers/partners-error-tag.ts`).
 */
export type PartnersError =
  // genéricos / borda
  | 'not-found' // 404
  | 'validation' // 400/422 input inválido
  | 'unauthorized' // 401 (sessão) — signOut
  | 'forbidden' // 403 (sem permissão RBAC)
  | 'conflict' // 409
  | 'connectivity' // backend fora / timeout
  | 'server' // 5xx / inesperado
  // colaboradores
  | 'collaborator-import-malformed' // CSV malformado
  | 'invalid-registration-transition' // situação cadastral só avança Pré → Cadastrado
  | 'deactivation-reason-required' // desativar colaborador exige motivo
  | 'collaborator-personal-data-immutable' // 409 — RG/nascimento/raça já gravados não mudam (core-api#1070)
  // autocadastro (#040) — rota pública token-based da 2ª fase do cadastro
  | 'autocadastro-invalid' // token desconhecido/expirado/usado (404) — anti-enumeração
  | 'autocadastro-cpf-mismatch' // 400 collaborator-autocadastro-cpf-mismatch — token preservado
  // fornecedores
  | 'invalid-service-category' // categoria fora do catálogo (39)
  | 'invalid-supplier-document' // 422 — não é CPF nem CNPJ válido (#1022)
  | 'supplier-document-duplicate' // 409 — CPF/CNPJ já cadastrado em outro fornecedor (#1022)
  // acordos (ACT)
  | 'act-number-duplicate' // 409 register/edit/act-number-duplicate
  | 'invalid-cnpj' // 422 invalid-cnpj
  | 'invalid-act-period' // 422 period-end-before-start / period-zero-duration
  | 'act-payment-target-required' // 422 act-payment-target-required
  // comum aos parceiros com destino de pagamento
  | 'invalid-pix-key'
  // geografia
  | 'invalid-state' // UF fora do catálogo
  | 'invalid-ibge-code' // município fora do catálogo
