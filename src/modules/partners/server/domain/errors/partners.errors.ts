/**
 * PartnersError — união discriminada (string-literal kebab-case EN) das falhas do módulo partners.
 * Slugs alinhados aos contratos do core-api (`/api/v1`) + locais. Mapeados para AppError/tags i18n na
 * borda do client (ver `client/data/helpers/partners-error-tag.ts`).
 */
export type PartnersError =
  | 'not-found'
  /** Dado inválido (400 ou 422). */
  | 'validation'
  /** Sessão inválida (401); encerra a sessão. */
  | 'unauthorized'
  /** Sem permissão (403). */
  | 'forbidden'
  | 'conflict'
  /** Back fora do ar ou tempo esgotado. */
  | 'connectivity'
  /** Falha do servidor (5xx) ou resposta inesperada. */
  | 'server'
  | 'collaborator-import-malformed'
  /** A situação cadastral só avança de pré-cadastro para cadastrado. */
  | 'invalid-registration-transition'
  | 'deactivation-reason-required'
  /** RG, nascimento ou raça já gravados não mudam (409, core-api#1070). */
  | 'collaborator-personal-data-immutable'
  /** Convite desconhecido, expirado ou usado (404), sem dizer qual para não revelar cadastros. */
  | 'autocadastro-invalid'
  /** CPF não confere com o do convite (400); o convite continua válido. */
  | 'autocadastro-cpf-mismatch'
  /** Categoria fora do catálogo. */
  | 'invalid-service-category'
  /** Não é CPF nem CNPJ válido (422, #1022). */
  | 'invalid-supplier-document'
  /** CPF ou CNPJ já cadastrado em outro fornecedor (409, #1022). */
  | 'supplier-document-duplicate'
  | 'act-number-duplicate'
  | 'invalid-cnpj'
  /** Fim da vigência igual ou anterior ao início (422). */
  | 'invalid-act-period'
  /** Repasse sem conta nem chave Pix (422). */
  | 'act-payment-target-required'
  /** Chave Pix que o core-api não aceita (422). */
  | 'invalid-pix-key'
  /** UF fora do catálogo. */
  | 'invalid-state'
  /** Município fora do catálogo. */
  | 'invalid-ibge-code'
