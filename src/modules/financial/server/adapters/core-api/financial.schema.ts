/**
 * Zod dos responses do core-api `/api/v2/financial` (boundary §IX). Valida o que entra do backend antes
 * de virar Model. Campos enum (`status`/`type`/`paymentMethod`/`kind`/`retentionType`) vêm como **string
 * tolerante** — a tradução para os literais do domínio acontece no mapper (`core-api-financial.ts`), com
 * fallback para drift (Fatia 1 tem só Draft/Open/Approved; o alvo são 7 estados). Money = string de centavos.
 */
import * as z from 'zod'

export const CoreApiPayableSchema = z.object({
  id: z.string().trim(),
  /** 'Parent' | 'Child' */
  kind: z.string().trim(),
  retentionType: z.string().trim().nullable(),
  valueCents: z.string().trim(),
  status: z.string().trim(),
  /** core-api#1057: quando a forma do título foi trocada depois da aprovação (null = nunca). Drift → null. */
  paymentMethodChangedAt: z.string().trim().nullish().catch(null),
})
export type CoreApiPayable = z.infer<typeof CoreApiPayableSchema>

/** Texto que o core-api pode omitir: ausente vira `null`. */
const optionalTextSchema = z
  .string()
  .trim()
  .nullish()
  .transform((text) => text ?? null)

const centsOrZeroSchema = z.string().trim().default('0')

const taxAmountsSchema = z.object({
  baseCents: z.string().trim(),
  rateBps: z.int().min(0),
  valueCents: z.string().trim(),
})

const retentionSchema = taxAmountsSchema.extend({ type: z.enum(['ISS', 'IRRF', 'INSS', 'CSRF']) })

const registeredTaxSchema = taxAmountsSchema.extend({
  type: z.enum(['ICMS', 'IPI', 'PIS', 'COFINS', 'CBS', 'IBS_Municipal', 'IBS_Estadual']),
})

/**
 * Documento devolvido pela consulta e por todas as gravações. Imposto de tipo desconhecido recusa a resposta
 * inteira: o rascunho é salvo com o formulário completo, então ignorá-lo o apagaria do documento.
 */
export const CoreApiDocumentSchema = z.object({
  id: z.string().trim(),
  status: z.string().trim(),
  type: z.string().trim().nullable(),
  documentNumber: z.string().trim().nullable(),
  series: optionalTextSchema,
  supplierRef: z.string().trim().nullable(),
  payeeKind: optionalTextSchema,
  approverRef: optionalTextSchema,
  contractRef: optionalTextSchema,
  contaDebitoRef: optionalTextSchema,
  accessKey: optionalTextSchema,
  sourceDiscountsCents: centsOrZeroSchema,
  discountsCents: centsOrZeroSchema,
  penaltyCents: centsOrZeroSchema,
  interestCents: centsOrZeroSchema,
  retentions: z.array(retentionSchema).default([]),
  registeredTaxes: z.array(registeredTaxSchema).default([]),
  paymentMethod: z.string().trim().nullable(),
  /** #273 — drift-tolerante (backend antigo → null) */
  paymentDetail: z.string().trim().nullable().catch(null),
  /** #197 — drift-tolerante (backend antigo → null) */
  competencia: z.string().trim().nullable().catch(null),
  grossValueCents: z.string().trim().nullable(),
  netValueCents: z.string().trim().nullable(),
  /** #163 — drift-tolerante (backend antigo → null) */
  issueDate: z.string().trim().nullable().catch(null),
  dueDate: z.string().trim().nullable(),
  description: z.string().trim().nullable(),
  /** #95/#147 — categorização: refs que o core JÁ devolve no GET /:id. Drift-tolerante (backend antigo → null). */
  budgetPlanRef: z.string().trim().nullable().catch(null),
  categoryRef: z.string().trim().nullable().catch(null),
  /** #502 (S1): folha da árvore do plano (backend antigo → null) */
  subcategoryRef: z.string().trim().nullable().catch(null),
  costCenterRef: z.string().trim().nullable().catch(null),
  programRef: z.string().trim().nullable().catch(null),
  payables: z.array(CoreApiPayableSchema),
  /** Optimistic lock — necessário p/ o PATCH (ajuste). Tolerante a drift (Fatia 1 pode não enviar) → 0. */
  version: z.int().min(0).catch(0),
  /** #568: comprovante-fonte (OCR). Objeto ou null. Tolerante a drift (backend antigo → sem campo → null). */
  attachment: z
    .object({
      fileName: z.string().trim(),
      mimeType: z.string().trim(),
      sizeBytes: z.int().min(0).catch(0),
      url: z.string().trim(),
    })
    .nullable()
    .catch(null),
})
export type CoreApiDocument = z.infer<typeof CoreApiDocumentSchema>

/** Item da lista (DTO fino da Fatia 1). */
export const CoreApiDocumentSummarySchema = z.object({
  id: z.string().trim(),
  status: z.string().trim(),
  documentNumber: z.string().trim().nullable(),
  type: z.string().trim().nullable(),
  supplierRef: z.string().trim().nullable(),
  netValueCents: z.string().trim().nullable(),
  dueDate: z.string().trim().nullable(),
  /** #163 — data de emissão no grid */
  issueDate: z.string().trim().nullable().catch(null),
  /** Enriquecido pela 012/#47: campos locais do documento no grid de Contas a Pagar. */
  series: z.string().trim().nullable().catch(null),
  grossValueCents: z.string().trim().nullable().catch(null),
  paymentMethod: z.string().trim().nullable().catch(null),
  contractRef: z.string().trim().nullable().catch(null),
  version: z.int().min(0).catch(0),
})
export type CoreApiDocumentSummary = z.infer<typeof CoreApiDocumentSummarySchema>

/** Paginação flat (não harmonizada — { items, page, pageSize, total }). */
export const CoreApiDocumentListSchema = z.object({
  items: z.array(CoreApiDocumentSummarySchema),
  page: z.int(),
  pageSize: z.int(),
  total: z.int(),
})
export type CoreApiDocumentList = z.infer<typeof CoreApiDocumentListSchema>

/** Resposta de `GET /documents/duplicate-check`. */
export const CoreApiDuplicateCheckSchema = z.object({
  duplicate: z.boolean(),
  existingDocumentId: optionalTextSchema,
})

/** #201: listagem payable-centric (GET /financial/payable-titles) — pai + filhos como linhas pagáveis. */
export const CoreApiPayableTitleSchema = z.object({
  payableId: z.string().trim(),
  documentId: z.string().trim(),
  documentNumber: z.string().trim().nullable().catch(null),
  series: z.string().trim().nullable().catch(null),
  documentType: z.string().trim().nullable().catch(null),
  kind: z.string().trim(),
  retentionType: z.string().trim().nullable().catch(null),
  valueCents: z.string().trim(),
  dueDate: z.string().trim(),
  status: z.string().trim(),
  supplierRef: z.string().trim().nullable().catch(null),
  contractRef: z.string().trim().nullable().catch(null),
  /** Data de pagamento (baixa). #231: date-only; null até pago. Match da conciliação: pagamento == saída. */
  paidAt: z.string().trim().nullable().catch(null).optional(),
  /** #229: paridade com o grid por documento (derivados do documento pai). Tolerantes (drift-safe). */
  issueDate: z.string().trim().nullable().catch(null).optional(),
  paymentMethod: z.string().trim().nullable().catch(null).optional(),
  version: z.int().catch(0).optional(),
  grossValueCents: z.string().trim().nullable().catch(null).optional(),
  netValueCents: z.string().trim().nullable().catch(null).optional(),
})
export const CoreApiPayableTitleListSchema = z.object({
  items: z.array(CoreApiPayableTitleSchema),
  page: z.int(),
  pageSize: z.int(),
  total: z.int(),
})
export type CoreApiPayableTitleList = z.infer<typeof CoreApiPayableTitleListSchema>

/** #536: resposta da contagem agregada (GET /payable-titles/counts). */
export const CoreApiPayableCountsSchema = z.object({
  total: z.int(),
  draft: z.int(),
  byStatus: z.record(z.string(), z.int()),
})
export type CoreApiPayableCounts = z.infer<typeof CoreApiPayableCountsSchema>

/** 042: widget "Últimos pagamentos" (GET /financial/dashboard/recent-payments) — Top-5 pagos. */
export const CoreApiRecentPaymentSchema = z.object({
  payableId: z.string().trim(),
  documentId: z.string().trim(),
  supplierRef: z.string().trim().nullable().catch(null),
  debitAccountRef: z.string().trim().nullable().catch(null),
  valueCents: z.string().trim().catch('0'),
  paidAt: z.string().trim().nullable().catch(null),
})
export type CoreApiRecentPayment = z.infer<typeof CoreApiRecentPaymentSchema>

export const CoreApiRecentPaymentListSchema = z.array(CoreApiRecentPaymentSchema)
export type CoreApiRecentPaymentList = z.infer<typeof CoreApiRecentPaymentListSchema>

/** Timeline (GET /documents/:id/timeline). Enum de evento tolerante — drift → descartado no mapper (filtro). */
export const CoreApiTimelineEntrySchema = z.object({
  eventType: z.string().trim(),
  target: z.object({ kind: z.string().trim(), id: z.string().trim() }),
  occurredAt: z.string().trim(),
  actor: z.string().trim().nullable().catch(null),
  /**
   * Spec 119 / core-api#61: motivo do marco (desfazimentos; baixa manual opcional). Tolerante: core-api
   * anterior não manda o campo → null.
   */
  reason: z.string().trim().nullish().catch(null),
  changes: z
    .array(
      z.object({
        field: z.string().trim().catch(''),
        before: z.string().trim().nullable().catch(null),
        after: z.string().trim().nullable().catch(null),
      }),
    )
    .catch([]),
})
export const CoreApiTimelineResponseSchema = z.object({
  entries: z.array(CoreApiTimelineEntrySchema),
})
export type CoreApiTimelineResponse = z.infer<typeof CoreApiTimelineResponseSchema>
