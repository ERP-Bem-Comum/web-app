/**
 * Zod de INPUT das server fns do Financeiro / Contas a Pagar (boundary §IX). Valida o que o client envia
 * antes de chamar o core-api. Money = string de CENTAVOS (`^\d+$`); datas `YYYY-MM-DD`; refs uuid;
 * `rateBps` int ≥ 0. Os asserts `_g_*` garantem schema ≡ tipo do domínio (`document.io.ts`). Espelha
 * `users.io-schemas.ts`.
 */
import * as z from 'zod'

import type * as D from '#modules/financial/server/domain/document.io.ts'
import type * as W from '#modules/financial/server/domain/document-write.io.ts'

const DOCUMENT_TYPES = ['NFS-e', 'DANFE', 'RPA', 'Fatura', 'Boleto', 'Recibo', 'Imposto'] as const
const PAYMENT_METHODS = [
  'TED',
  'TransferenciaBancaria',
  'PIX',
  'Boleto',
  'CartaoCorporativo',
  'Cambio',
  'GuiaRecolhimento',
  'Outro',
] as const
const DOCUMENT_STATUSES = [
  'Rascunho',
  'Aberto',
  'Aprovado',
  'Transmitido',
  'Recusado',
  'Pago',
  'Conciliado',
] as const
const RETENTION_TYPES = ['ISS', 'IRRF', 'INSS', 'CSRF'] as const
const REGISTERED_TAX_TYPES = ['ICMS', 'IPI', 'PIS', 'COFINS', 'CBS', 'IBS_Municipal', 'IBS_Estadual'] as const

const CentsSchema = z.string().trim().regex(/^\d+$/)
const DateSchema = z.iso.date() // YYYY-MM-DD

const RetentionItemSchema = z.object({
  type: z.enum(RETENTION_TYPES),
  baseCents: CentsSchema,
  rateBps: z.int().min(0),
  valueCents: CentsSchema,
})

const RegisteredTaxItemSchema = z.object({
  type: z.enum(REGISTERED_TAX_TYPES),
  baseCents: CentsSchema,
  rateBps: z.int().min(0),
  valueCents: CentsSchema,
})

/** Campos do formulário de documento. Todos são opcionais no rascunho; o lançamento é conferido pela tela. */
const documentFormShape = {
  type: z.enum(DOCUMENT_TYPES).optional(),
  documentNumber: z.string().trim().min(1).max(60).optional(),
  series: z.string().trim().max(20).optional(),
  supplierRef: z.uuid().optional(),
  payeeKind: z.enum(['supplier', 'financier', 'act', 'collaborator']).optional(),
  approverRef: z.uuid().optional(),
  contractRef: z.uuid().optional(),
  budgetPlanRef: z.uuid().optional(),
  categoryRef: z.uuid().optional(),
  subcategoryRef: z.uuid().optional(),
  costCenterRef: z.uuid().optional(),
  programRef: z.uuid().optional(),
  contaDebitoRef: z.uuid().optional(),
  accessKey: z.string().trim().min(1).max(64).optional(),
  paymentDetail: z.string().trim().min(1).max(255).optional(),
  competencia: z
    .string()
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  grossValueCents: CentsSchema.optional(),
  sourceDiscountsCents: CentsSchema.optional(),
  discountsCents: CentsSchema.optional(),
  penaltyCents: CentsSchema.optional(),
  interestCents: CentsSchema.optional(),
  retentions: z.array(RetentionItemSchema).readonly(),
  registeredTaxes: z.array(RegisteredTaxItemSchema).readonly(),
  issueDate: DateSchema.optional(),
  dueDate: DateSchema.optional(),
  description: z.string().trim().max(500).optional(),
}

/** Entrada do lançamento direto e do rascunho novo. O comprovante, quando há, é gravado junto. */
export const CreateDocumentInputSchema = z.object({
  ...documentFormShape,
  asDraft: z.boolean().optional(),
  sourceFile: z
    .object({
      fileName: z.string().trim().min(1).max(255),
      mimeType: z.enum(['application/pdf', 'text/xml', 'application/xml']),
      base64: z.string().trim().min(1),
    })
    .optional(),
})

/** Entrada de salvar de novo ou concluir um rascunho, com a versão que o usuário abriu. */
export const DraftWriteInputSchema = z.object({
  id: z.uuid(),
  version: z.int().min(0),
  form: z.object(documentFormShape),
})

/** Entrada da conferência de nota já lançada. */
export const DocumentIdentitySchema = z.object({
  type: z.enum(DOCUMENT_TYPES),
  supplierRef: z.uuid().optional(),
  documentNumber: z.string().trim().min(1).max(60).optional(),
  series: z.string().trim().max(20).optional(),
  accessKey: z.string().trim().min(1).max(60).optional(),
})

// Ajuste (PATCH /documents/:id).
export const AdjustDocumentInputSchema = z.object({
  id: z.uuid(),
  version: z.int().min(0),
  grossValueCents: CentsSchema.optional(),
  sourceDiscountsCents: CentsSchema.optional(),
  discountsCents: CentsSchema.optional(),
  penaltyCents: CentsSchema.optional(),
  interestCents: CentsSchema.optional(),
  retentions: z.array(RetentionItemSchema).readonly().optional(),
  dueDate: DateSchema.optional(),
  description: z.string().trim().max(500).nullish(),
  paymentDetail: z.string().trim().min(1).max(255).nullish(), // #284: editar o complemento; null = limpar
  paymentMethod: z.enum(PAYMENT_METHODS).optional(), // core-api#1057: só no Aprovado
  taxonomy: z
    .object({
      programRef: z.uuid(),
      budgetPlanRef: z.uuid(),
      costCenterRef: z.uuid(),
      categoryRef: z.uuid(),
      subcategoryRef: z.uuid(),
    })
    .optional(), // core-api#1057: os 5 níveis juntos
})

// Aprovar / desfazer aprovação (POST /documents/:id/{approve,undo-approval}).
export const ApproveInputSchema = z.object({
  id: z.uuid(),
  version: z.int().min(0),
})

// Cancelar (DELETE /documents/:id). `version` = optimistic lock exigido pelo core-api no corpo.
export const CancelInputSchema = z.object({ id: z.uuid(), version: z.int().min(0) })

// #270: vencimento de UM título ISOLADO (PATCH /documents/:id/payables/:payableId). `version` = optimistic
// lock; `dueDate` date-only. NÃO propaga pai↔filhos (é o ponto do endpoint).
export const UpdatePayableDueDateInputSchema = z.object({
  documentId: z.uuid(),
  payableId: z.uuid(),
  version: z.int().min(0),
  dueDate: DateSchema,
  // CAS por valor (core-api ADR-0063): o vencimento lido pelo operador. Obrigatório — sem ele o
  // core-api responde 400, e aceitar a ausência aqui só adiaria a falha para a borda de lá.
  expectedDueDate: DateSchema,
})

// #224: baixa manual de um título (POST /documents/:id/payables/:payableId/manual-payment).
export const ManualPaymentInputSchema = z.object({
  documentId: z.uuid(),
  payableId: z.uuid(),
  version: z.int().min(0),
  paidAt: DateSchema.optional(), // #232: data de pagamento (YYYY-MM-DD); ausente → backend usa now
  reason: z.string().trim().min(1).max(500).optional(),
})

// Spec 119 / core-api#61: desfazer baixa — motivo obrigatório (o core-api também exige).
export const UndoPayableInputSchema = z.object({
  documentId: z.uuid(),
  payableId: z.uuid(),
  version: z.int().min(0),
  reason: z.string().trim().min(1).max(500),
})

// Listagem (GET /documents).
export const ListDocumentsInputSchema = z.object({
  status: z.enum(DOCUMENT_STATUSES).optional(),
  supplierRef: z.uuid().optional(),
  type: z.string().trim().optional(),
  dueFrom: DateSchema.optional(),
  dueTo: DateSchema.optional(),
  issuedFrom: DateSchema.optional(), // filtro por data de emissão (#163), janela inclusiva
  issuedTo: DateSchema.optional(),
  page: z.int().min(1).default(1),
  pageSize: z.int().min(1).max(100).default(20),
})

// #536: input da contagem agregada (chips) — mesmos filtros da lista, sem status/paginação.
// CAS-43: + Emissão (issuedFrom/issuedTo). Sem estas chaves o Zod as DESCARTAVA em silêncio e o filtro de
// Emissão, habilitado na tela, não chegava ao core-api — grid, chips e CSV saíam fora do período.
export const PayableCountsInputSchema = z.object({
  supplierRef: z.uuid().optional(),
  dueFrom: DateSchema.optional(),
  dueTo: DateSchema.optional(),
  issuedFrom: DateSchema.optional(), // janela inclusiva; cada extremo vale sozinho
  issuedTo: DateSchema.optional(),
  type: z.string().trim().optional(), // documentType — o core-api valida o enum
})

// #201: listagem por título. CAS-43: o `/payable-titles` aceita Emissão desde o core-api do CAS-40.
export const ListPayableTitlesInputSchema = z.object({
  status: z.enum(DOCUMENT_STATUSES).optional(),
  type: z.string().trim().optional(),
  supplierRef: z.uuid().optional(),
  dueFrom: DateSchema.optional(),
  dueTo: DateSchema.optional(),
  issuedFrom: DateSchema.optional(),
  issuedTo: DateSchema.optional(),
  page: z.int().min(1).default(1),
  pageSize: z.int().min(1).max(100).default(20),
})

// ── Guardas schema ≡ domínio (§IV/§VI) ──────────────────────────────────────────
type Extends<A, B> = [A] extends [B] ? true : false
/** Exige o mesmo tipo e as mesmas chaves: só a atribuição mútua deixaria passar um campo opcional a menos. */
type AssertEqual<A, B> = [
  Extends<A, B>,
  Extends<B, A>,
  Extends<keyof A, keyof B>,
  Extends<keyof B, keyof A>,
] extends [true, true, true, true]
  ? true
  : never
const _g_create: AssertEqual<z.infer<typeof CreateDocumentInputSchema>, D.CreateDocumentInput> = true
const _g_draft: AssertEqual<z.infer<typeof DraftWriteInputSchema>, W.DraftWriteInput> = true
const _g_identity: AssertEqual<z.infer<typeof DocumentIdentitySchema>, W.DocumentIdentity> = true
const _g_adjust: AssertEqual<z.infer<typeof AdjustDocumentInputSchema>, D.AdjustDocumentInput> = true
const _g_approve: AssertEqual<z.infer<typeof ApproveInputSchema>, D.ApproveInput> = true
const _g_cancel: AssertEqual<z.infer<typeof CancelInputSchema>, D.CancelInput> = true
const _g_paydue: AssertEqual<
  z.infer<typeof UpdatePayableDueDateInputSchema>,
  D.UpdatePayableDueDateInput
> = true
const _g_manualpay: AssertEqual<z.infer<typeof ManualPaymentInputSchema>, D.ManualPaymentInput> = true
const _g_undopay: AssertEqual<z.infer<typeof UndoPayableInputSchema>, D.UndoPayableInput> = true
const _g_list: AssertEqual<z.infer<typeof ListDocumentsInputSchema>, D.ListDocumentsInput> = true
