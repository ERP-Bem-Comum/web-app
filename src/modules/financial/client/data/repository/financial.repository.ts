/**
 * FinancialRepository — porta do client para o BFF. Converte `{ ok, data|error }` → `Result` (§II). Tipos
 * do próprio `data/model`; `FinancialError`/`FnResult` do `financial-error.ts` neutro (boundary §I). Fns
 * injetadas (testável). Espelha `users.repository.ts`.
 */
import { ok, err, type Result } from '#shared/primitives/result.ts'
import type {
  ListDocumentsInput,
  DocumentListResponse,
  DocumentDetail,
  CreateDocumentInput,
  AdjustDocumentInput,
  ApproveInput,
  UpdatePayableDueDateInput,
  CancelInput,
  ManualPaymentInput,
  UndoPayableInput,
  ListPayableTitlesInput,
  PayableTitleListResponse,
  PayableCountsInput,
  PayableCounts,
  DocumentTimelineEntry,
  DocumentSourceFile,
} from '#modules/financial/client/data/model/document.model.ts'
import type {
  DocumentIdentity,
  DraftWriteInput,
  DuplicateNotice,
  WriteRejection,
} from '#modules/financial/client/data/model/document-write.model.ts'
import type { RecentPayment } from '#modules/financial/client/data/model/recent-payment.model.ts'
import type {
  PreviewRemittanceInput,
  RemittancePreview,
  GenerateRemittanceInput,
  GeneratedRemittance,
  FinancialFailure,
  RemittanceFile,
} from '#modules/financial/client/data/model/remittance.model.ts'
import type { DashboardStatistics } from '#modules/financial/client/data/model/dashboard-statistics.model.ts'
import type {
  DashboardRealizedInput,
  DashboardRealizedResult,
} from '#modules/financial/client/data/model/dashboard-realized.model.ts'
import type { FinancialError, FnResult } from '#modules/financial/client/data/repository/financial-error.ts'

type ListFn = (opts: { data: ListDocumentsInput }) => Promise<FnResult<DocumentListResponse>>
type ListTitlesFn = (opts: { data: ListPayableTitlesInput }) => Promise<FnResult<PayableTitleListResponse>>
type PayableCountsFn = (opts: { data: PayableCountsInput }) => Promise<FnResult<PayableCounts>>
/** specs/101: conjunto COMPLETO do filtro (o BFF varre as páginas). Mesmo input da listagem paginada. */
type ListAllTitlesFn = (opts: { data: ListPayableTitlesInput }) => Promise<FnResult<PayableTitleListResponse>>
/** CAS-43/44: idem para os documentos (rascunhos do chip "Rascunho"). Mesmo input da listagem paginada. */
type ListAllDocumentsFn = (opts: { data: ListDocumentsInput }) => Promise<FnResult<DocumentListResponse>>
/** VAN (core-api#728): pré-voo do lote. POST porque a seleção vai no corpo — não porque escreva algo. */
type PreviewRemittanceFn = (opts: { data: PreviewRemittanceInput }) => Promise<FnResult<RemittancePreview>>
/** Geração: o retorno do erro NÃO é o `FnResult` comum — traz a mensagem do core-api junto da tag. */
type GenerateRemittanceFn = (opts: {
  data: GenerateRemittanceInput
}) => Promise<
  | Readonly<{ ok: true; data: GeneratedRemittance }>
  | Readonly<{ ok: false; error: FinancialError; message: string | null }>
>
/**
 * specs/103: download do arquivo da remessa. Mesmo formato de erro da geração (tag + mensagem): os dois
 * motivos novos chegam colapsados do core-api, e só o texto PT-BR os distingue.
 */
type DownloadRemittanceFileFn = (opts: {
  data: { remittanceId: string }
}) => Promise<
  | Readonly<{ ok: true; data: RemittanceFile }>
  | Readonly<{ ok: false; error: FinancialError; message: string | null }>
>
type GetFn = (opts: { data: { id: string } }) => Promise<FnResult<DocumentDetail>>
type SourceFileFn = (opts: { data: { id: string } }) => Promise<FnResult<DocumentSourceFile>>
type TimelineFn = (opts: { data: { id: string } }) => Promise<FnResult<readonly DocumentTimelineEntry[]>>
type WriteFnResult<T> = Readonly<{ ok: true; data: T }> | Readonly<{ ok: false; error: WriteRejection }>
type CreateFn = (opts: { data: CreateDocumentInput }) => Promise<WriteFnResult<DocumentDetail>>
type DraftWriteFn = (opts: { data: DraftWriteInput }) => Promise<WriteFnResult<DocumentDetail>>
type FindDuplicateFn = (opts: { data: DocumentIdentity }) => Promise<FnResult<DuplicateNotice | null>>
type AdjustFn = (opts: {
  data: AdjustDocumentInput
}) => Promise<
  | Readonly<{ ok: true; data: DocumentDetail }>
  | Readonly<{ ok: false; error: FinancialError; message: string | null }>
>
/**
 * Aprovar / desfazer: a fn devolve a MENSAGEM PT-BR junto da tag. As quatro recusas do aprovador
 * chegam colapsadas num 422 só, e só o texto do core-api as separa (ver `FinancialFailure`).
 */
type ApproveFn = (opts: {
  data: ApproveInput
}) => Promise<
  | Readonly<{ ok: true; data: DocumentDetail }>
  | Readonly<{ ok: false; error: FinancialError; message: string | null }>
>
type UpdatePayableDueDateFn = (opts: { data: UpdatePayableDueDateInput }) => Promise<FnResult<DocumentDetail>>
type CancelFn = (opts: {
  data: CancelInput
}) => Promise<Readonly<{ ok: true }> | Readonly<{ ok: false; error: WriteRejection }>>
type PayFn = (opts: { data: ManualPaymentInput }) => Promise<FnResult<DocumentDetail>>
/** Spec 119: desfazer baixa — falha COM TEXTO, como o `ApproveFn` (as recusas são todas 409). */
type UndoPayableFn = (opts: {
  data: UndoPayableInput
}) => Promise<
  | Readonly<{ ok: true; data: DocumentDetail }>
  | Readonly<{ ok: false; error: FinancialError; message: string | null }>
>
/** 042: widget "Últimos pagamentos" — sem input (Top-5 do backend). */
type RecentPaymentsFn = () => Promise<FnResult<readonly RecentPayment[]>>
/** 052: estatísticas do Dashboard — sem input (o BFF compõe o DTO completo). */
type DashboardStatisticsFn = () => Promise<FnResult<DashboardStatistics>>
/** specs/096 P3: gráfico Realizado × Previsto — input (ano + seleção); o BFF lista aprovados + fan-out. */
type DashboardRealizedFn = (opts: {
  data: DashboardRealizedInput
}) => Promise<FnResult<DashboardRealizedResult>>

export type FinancialRepository = Readonly<{
  list: (input: ListDocumentsInput) => Promise<Result<DocumentListResponse, FinancialError>>
  /** #201: listagem por título (pai + filhos). */
  listPayableTitles: (
    input: ListPayableTitlesInput,
  ) => Promise<Result<PayableTitleListResponse, FinancialError>>
  /** specs/101: TODOS os títulos do filtro — busca, seleção e remessa não podem enxergar só a página. */
  listAllPayableTitles: (
    input: ListPayableTitlesInput,
  ) => Promise<Result<PayableTitleListResponse, FinancialError>>
  /** CAS-43/44: TODOS os documentos do filtro — o export do chip "Rascunho" não pode sair só com a página. */
  listAllDocuments: (input: ListDocumentsInput) => Promise<Result<DocumentListResponse, FinancialError>>
  /** #536: contagem agregada por status (chips do grid). */
  getPayableCounts: (input: PayableCountsInput) => Promise<Result<PayableCounts, FinancialError>>
  /** VAN (core-api#728): pré-voo do lote — o que sai e o que não sai, ANTES de gerar. Leitura pura. */
  previewRemittance: (input: PreviewRemittanceInput) => Promise<Result<RemittancePreview, FinancialError>>
  /** VAN: GERA — enfileira pagamento no banco. Erro traz a mensagem PT-BR do core-api. */
  generateRemittance: (
    input: GenerateRemittanceInput,
  ) => Promise<Result<GeneratedRemittance, FinancialFailure>>
  /**
   * specs/103: cópia do arquivo para conferência. Oferecida em TODO ambiente (decisão da P.O., 21/08) —
   * onde o core-api ainda não registra a rota, o erro traz o recado, e a tela não esconde o botão.
   */
  downloadRemittanceFile: (remittanceId: string) => Promise<Result<RemittanceFile, FinancialFailure>>
  getById: (id: string) => Promise<Result<DocumentDetail, FinancialError>>
  /** #568: comprovante-fonte (bytes base64 + mimeType). Busca lazy (só quando há anexo). CA4: via server-fn. */
  getSourceFile: (id: string) => Promise<Result<DocumentSourceFile, FinancialError>>
  /** Trilha de auditoria (entradas enriquecidas com o nome do autor). */
  getTimeline: (id: string) => Promise<Result<readonly DocumentTimelineEntry[], FinancialError>>
  create: (input: CreateDocumentInput) => Promise<Result<DocumentDetail, WriteRejection>>
  /** Salva de novo um rascunho, trocando o formulário inteiro. */
  updateDraft: (input: DraftWriteInput) => Promise<Result<DocumentDetail, WriteRejection>>
  /** Conclui um rascunho: o mesmo documento passa a Aberto. */
  submitDraft: (input: DraftWriteInput) => Promise<Result<DocumentDetail, WriteRejection>>
  /** Procura um documento já lançado com a mesma identidade. Rascunho não conta. */
  findDuplicate: (identity: DocumentIdentity) => Promise<Result<DuplicateNotice | null, FinancialError>>
  adjust: (input: AdjustDocumentInput) => Promise<Result<DocumentDetail, FinancialFailure>>
  approve: (input: ApproveInput) => Promise<Result<DocumentDetail, FinancialFailure>>
  /** #270: vencimento de UM título isolado (não propaga pai↔filhos). */
  updatePayableDueDate: (input: UpdatePayableDueDateInput) => Promise<Result<DocumentDetail, FinancialError>>
  undoApproval: (input: ApproveInput) => Promise<Result<DocumentDetail, FinancialFailure>>
  cancel: (input: CancelInput) => Promise<Result<void, WriteRejection>>
  /** #224: baixa manual de um título (Aprovado→Pago). */
  registerManualPayment: (input: ManualPaymentInput) => Promise<Result<DocumentDetail, FinancialError>>
  /** Spec 119 / core-api#61: desfazer a baixa (Pago → status anterior). */
  undoManualPayment: (input: UndoPayableInput) => Promise<Result<DocumentDetail, FinancialFailure>>
  /** 042: Top-5 pagamentos recentes (widget do Dashboard). Sem input. */
  getRecentPayments: () => Promise<Result<readonly RecentPayment[], FinancialError>>
  /** 052: estatísticas do Dashboard (DTO completo composto no BFF). Sem input. */
  getDashboardStatistics: () => Promise<Result<DashboardStatistics, FinancialError>>
  /** specs/096 P3: gráfico Realizado × Previsto (planos aprovados vigentes; todos somados | 1 plano). */
  getDashboardRealized: (
    input: DashboardRealizedInput,
  ) => Promise<Result<DashboardRealizedResult, FinancialError>>
}>

export const createFinancialRepository = (
  deps: Readonly<{
    listDocumentsFn: ListFn
    listPayableTitlesFn: ListTitlesFn
    payableCountsFn: PayableCountsFn
    listAllPayableTitlesFn: ListAllTitlesFn
    listAllDocumentsFn: ListAllDocumentsFn
    previewRemittanceFn: PreviewRemittanceFn
    generateRemittanceFn: GenerateRemittanceFn
    downloadRemittanceFileFn: DownloadRemittanceFileFn
    getDocumentFn: GetFn
    getDocumentSourceFileFn: SourceFileFn
    getDocumentTimelineFn: TimelineFn
    createDocumentFn: CreateFn
    updateDraftFn: DraftWriteFn
    submitDraftFn: DraftWriteFn
    findDuplicateDocumentFn: FindDuplicateFn
    adjustDocumentFn: AdjustFn
    approveDocumentFn: ApproveFn
    updatePayableDueDateFn: UpdatePayableDueDateFn
    undoApprovalFn: ApproveFn
    cancelDocumentFn: CancelFn
    registerManualPaymentFn: PayFn
    undoManualPaymentFn: UndoPayableFn
    recentPaymentsFn: RecentPaymentsFn
    dashboardStatisticsFn: DashboardStatisticsFn
    dashboardRealizedFn: DashboardRealizedFn
  }>,
): FinancialRepository => ({
  list: async (input) => {
    const res = await deps.listDocumentsFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  listPayableTitles: async (input) => {
    const res = await deps.listPayableTitlesFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  listAllPayableTitles: async (input) => {
    const res = await deps.listAllPayableTitlesFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  listAllDocuments: async (input) => {
    const res = await deps.listAllDocumentsFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  getPayableCounts: async (input) => {
    const res = await deps.payableCountsFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  previewRemittance: async (input) => {
    const res = await deps.previewRemittanceFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  generateRemittance: async (input) => {
    const res = await deps.generateRemittanceFn({ data: input })
    return res.ok ? ok(res.data) : err({ error: res.error, message: res.message })
  },
  downloadRemittanceFile: async (remittanceId) => {
    const res = await deps.downloadRemittanceFileFn({ data: { remittanceId } })
    return res.ok ? ok(res.data) : err({ error: res.error, message: res.message })
  },
  getById: async (id) => {
    const res = await deps.getDocumentFn({ data: { id } })
    return res.ok ? ok(res.data) : err(res.error)
  },
  getSourceFile: async (id) => {
    const res = await deps.getDocumentSourceFileFn({ data: { id } })
    return res.ok ? ok(res.data) : err(res.error)
  },
  getTimeline: async (id) => {
    const res = await deps.getDocumentTimelineFn({ data: { id } })
    return res.ok ? ok(res.data) : err(res.error)
  },
  create: async (input) => {
    const res = await deps.createDocumentFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  updateDraft: async (input) => {
    const res = await deps.updateDraftFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  submitDraft: async (input) => {
    const res = await deps.submitDraftFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  findDuplicate: async (identity) => {
    const res = await deps.findDuplicateDocumentFn({ data: identity })
    return res.ok ? ok(res.data) : err(res.error)
  },
  adjust: async (input) => {
    const res = await deps.adjustDocumentFn({ data: input })
    return res.ok ? ok(res.data) : err({ error: res.error, message: res.message })
  },
  approve: async (input) => {
    const res = await deps.approveDocumentFn({ data: input })
    return res.ok ? ok(res.data) : err({ error: res.error, message: res.message })
  },
  updatePayableDueDate: async (input) => {
    const res = await deps.updatePayableDueDateFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  undoApproval: async (input) => {
    const res = await deps.undoApprovalFn({ data: input })
    return res.ok ? ok(res.data) : err({ error: res.error, message: res.message })
  },
  cancel: async (input) => {
    const res = await deps.cancelDocumentFn({ data: input })
    return res.ok ? ok(undefined) : err(res.error)
  },
  registerManualPayment: async (input) => {
    const res = await deps.registerManualPaymentFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
  undoManualPayment: async (input) => {
    const res = await deps.undoManualPaymentFn({ data: input })
    return res.ok ? ok(res.data) : err({ error: res.error, message: res.message })
  },
  getRecentPayments: async () => {
    const res = await deps.recentPaymentsFn()
    return res.ok ? ok(res.data) : err(res.error)
  },
  getDashboardStatistics: async () => {
    const res = await deps.dashboardStatisticsFn()
    return res.ok ? ok(res.data) : err(res.error)
  },
  getDashboardRealized: async (input) => {
    const res = await deps.dashboardRealizedFn({ data: input })
    return res.ok ? ok(res.data) : err(res.error)
  },
})
