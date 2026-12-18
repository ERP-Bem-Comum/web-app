/**
 * Model do client (client-data) — tipos de I/O do repository do Financeiro, espelhando `document.io.ts`.
 * Tipos locais (não importa server/domain — boundary §I). Money = string de centavos; alíquota = bps.
 */

export type DocumentType = 'NFS-e' | 'DANFE' | 'RPA' | 'Fatura' | 'Boleto' | 'Recibo' | 'Imposto'
export type PaymentMethod =
  | 'TED'
  | 'TransferenciaBancaria'
  | 'PIX'
  | 'Boleto'
  | 'CartaoCorporativo'
  | 'Cambio'
  | 'GuiaRecolhimento'
  | 'Outro'
export type DocumentStatus =
  'Rascunho' | 'Aberto' | 'Aprovado' | 'Transmitido' | 'Recusado' | 'Pago' | 'Conciliado'
export type RetentionType = 'ISS' | 'IRRF' | 'INSS' | 'CSRF'
export type RegisteredTaxType = 'ICMS' | 'IPI' | 'PIS' | 'COFINS' | 'CBS' | 'IBS_Municipal' | 'IBS_Estadual'
export type PayableKind = 'Parent' | 'Child'

export type RetentionInput = Readonly<{
  type: RetentionType
  baseCents: string
  rateBps: number
  valueCents: string
}>
export type RegisteredTaxInput = Readonly<{
  type: RegisteredTaxType
  baseCents: string
  rateBps: number
  valueCents: string
}>

/** Tipo do favorecido (#90) — espelha o enum do core-api; mesmos valores do PartnerKind do front. */
export type PayeeKind = 'supplier' | 'financier' | 'act' | 'collaborator'

/** #577: comprovante anexado no create atômico. base64 dos bytes + mimeType na allowlist (pdf/xml). */
export type SourceFileInput = Readonly<{
  fileName: string
  mimeType: 'application/pdf' | 'text/xml' | 'application/xml'
  base64: string
}>

export type CreateDocumentInput = Readonly<{
  /**
   * #534: no RASCUNHO (asDraft) o core-api aceita estes 5 opcionais (superRefine reexige só p/ asDraft:false).
   * O gating do lançamento (Open) vive na UI (`canSubmit`); o rascunho salva parcial.
   */
  type?: DocumentType
  documentNumber?: string
  series?: string
  supplierRef?: string
  /** tipo do favorecido (#90) — derivado do parceiro; backend default 'supplier' */
  payeeKind?: PayeeKind
  /** aprovador escolhido (#148) — UUID de usuário com payable:approve */
  approverRef?: string
  contractRef?: string
  budgetPlanRef?: string
  categoryRef?: string
  /** #502 (S1): folha da árvore do plano — carimbada em campo próprio (não mais dobrada em categoryRef) */
  subcategoryRef?: string
  /** centro de custo (#147) — backend aceita no documento (corrige drift do schema) */
  costCenterRef?: string
  programRef?: string
  /** #197: conta-débito (conta-cedente da conciliação) — a baixa vai p/ ela */
  contaDebitoRef?: string
  /** #115: chave de acesso (44 dígitos) — obrigatória p/ DANFE no lançamento */
  accessKey?: string
  /** #273: complemento da forma de pagamento (linha digitável, id de cartão, ref de câmbio) */
  paymentDetail?: string
  /** #197: competência (YYYY-MM) — opcional; validada por VO no domínio do backend */
  competencia?: string
  paymentMethod?: PaymentMethod
  grossValueCents?: string
  sourceDiscountsCents?: string
  discountsCents?: string
  penaltyCents?: string
  interestCents?: string
  retentions: readonly RetentionInput[]
  registeredTaxes: readonly RegisteredTaxInput[]
  /** data de emissão (#163) — opcional em Rascunho e Aberto */
  issueDate?: string
  /** opcional p/ rascunho (asDraft); obrigatório no lançamento (gating na UI) */
  dueDate?: string
  description?: string
  /** true → Rascunho (campos opcionais, sem títulos); default false → Aberto */
  asDraft?: boolean
  /** #577: comprovante enviado JUNTO no create atômico (rota /with-source-file). base64 + mimeType (pdf/xml). */
  sourceFile?: SourceFileInput
}>

export type AdjustDocumentInput = Readonly<{
  id: string
  version: number
  grossValueCents?: string
  sourceDiscountsCents?: string
  discountsCents?: string
  penaltyCents?: string
  interestCents?: string
  retentions?: readonly RetentionInput[]
  dueDate?: string
  description?: string | null
  /** #273/#284: complemento da forma — editável no ajuste; null = limpar */
  paymentDetail?: string | null
  /** core-api#1057: só no Aprovado (título pai) */
  paymentMethod?: PaymentMethod
  /** core-api#1057: só no Aprovado — o caminho inteiro da árvore do plano, os 5 níveis juntos. */
  taxonomy?: Readonly<{
    programRef: string
    budgetPlanRef: string
    costCenterRef: string
    categoryRef: string
    subcategoryRef: string
  }>
}>

export type ApproveInput = Readonly<{ id: string; version: number }>

/** #270: vencimento de UM título isolado (não propaga pai↔filhos). `dueDate` date-only YYYY-MM-DD. */
export type UpdatePayableDueDateInput = Readonly<{
  documentId: string
  payableId: string
  /** ⚠️ Já não protege esta escrita — ela não toca o documento (core-api ADR-0063). Ver abaixo. */
  version: number
  dueDate: string
  /**
   * Pré-condição do compare-and-swap: o vencimento que estava na tela. O core-api só grava se o título
   * ainda estiver com ele; senão, 409. Sai do `dueIso` da linha — o valor CRU, nunca o texto formatado.
   */
  expectedDueDate: string
}>
export type CancelInput = Readonly<{ id: string; version: number }>

/** Trilha de auditoria (GET /documents/:id/timeline) — entrada ENRIQUECIDA (nome do autor resolvido no BFF). */
export type TimelineEventType =
  | 'DocumentDraftSaved'
  | 'DocumentSaved'
  | 'PayableApproved'
  | 'ApprovalUndone'
  | 'PayableManuallyPaid'
  /** conciliação (agregado separado) — entra na trilha via core-api#406 */
  | 'PayableReconciled'
  | 'ReconciliationUndone'
  /** spec 119: baixa desfeita, com motivo */
  | 'ManualPaymentUndone'
  /** core-api#823: título saiu numa remessa */
  | 'PayableTransmitted'
export type TimelineChange = Readonly<{ field: string; before: string | null; after: string | null }>
export type DocumentTimelineEntry = Readonly<{
  eventType: TimelineEventType
  targetKind: 'Document' | 'Payable'
  targetId: string
  occurredAt: string
  /** ação automática (actor null); a View mostra "Sistema" */
  isSystem: boolean
  /** null com isSystem=false = humano não-resolvido → a View mostra "—" */
  actorName: string | null
  /** spec 119: motivo do marco (desfazimentos); null na maioria */
  reason: string | null
  changes: readonly TimelineChange[]
}>

/**
 * #224: baixa manual de um título (Aprovado→Pago). version = do documento (optimistic lock).
 * paidAt (#232) = data de pagamento (saída bancária, retroativa); ausente → backend usa now.
 */
export type ManualPaymentInput = Readonly<{
  documentId: string
  payableId: string
  version: number
  paidAt?: string
  reason?: string
}>

/** Spec 119 / core-api#61: desfazer a baixa de UM título. Motivo obrigatório. */
export type UndoPayableInput = Readonly<{
  documentId: string
  payableId: string
  version: number
  reason: string
}>

export type ListDocumentsInput = Readonly<{
  status?: DocumentStatus
  supplierRef?: string
  type?: string
  dueFrom?: string
  dueTo?: string
  /** filtro por data de emissão (#163), janela inclusiva */
  issuedFrom?: string
  issuedTo?: string
  page: number
  pageSize: number
}>

export type Payable = Readonly<{
  id: string
  kind: PayableKind
  retentionType: RetentionType | null
  valueCents: string
  status: DocumentStatus
  /** core-api#1057: forma trocada depois da aprovação (ISO); null = nunca */
  paymentMethodChangedAt: string | null
}>

/**
 * #62/Feature 2 (core-api#568): comprovante-fonte do documento. `url` é o endpoint proxy que serve os
 * bytes INLINE (nunca acessado direto pelo browser — o fetch passa pela server-fn, §III/§IX). null = sem anexo.
 */
export type DocumentAttachment = Readonly<{
  fileName: string
  mimeType: string
  sizeBytes: number
  url: string
}>

/**
 * Bytes do comprovante-fonte trazidos pela server-fn (base64) + o mimeType — o client monta um blob/File
 * e renderiza na área de OCR (reusa o web view do "Lançar Documento"). O browser NUNCA fala com o core-api.
 */
export type DocumentSourceFile = Readonly<{ base64: string; mimeType: string }>

export type DocumentDetail = Readonly<{
  id: string
  status: DocumentStatus
  type: DocumentType | null
  documentNumber: string | null
  series: string | null
  supplierRef: string | null
  payeeKind: PayeeKind | null
  approverRef: string | null
  contractRef: string | null
  contaDebitoRef: string | null
  accessKey: string | null
  paymentMethod: PaymentMethod | null
  /** #273: complemento da forma de pagamento; null quando não informado */
  paymentDetail: string | null
  /** #197: competência (YYYY-MM); null quando não informada */
  competencia: string | null
  grossValueCents: string | null
  sourceDiscountsCents: string
  discountsCents: string
  penaltyCents: string
  interestCents: string
  retentions: readonly RetentionInput[]
  registeredTaxes: readonly RegisteredTaxInput[]
  netValueCents: string | null
  /** YYYY-MM-DD (#163); null quando não informado */
  issueDate: string | null
  dueDate: string | null
  description: string | null
  /** #95/#147 — categorização (refs do GET /:id; resolvidas p/ nome no drawer). null = não informado. */
  budgetPlanRef: string | null
  /** categoria escolhida; #502(S1): docs novos = a CATEGORIA (não mais a folha) */
  categoryRef: string | null
  /** #502 (S1): folha da árvore do plano; null em docs antigos (folha vinha em categoryRef) */
  subcategoryRef: string | null
  costCenterRef: string | null
  programRef: string | null
  payables: readonly Payable[]
  /** optimistic lock — reenviado no PATCH (ajuste) */
  version: number
  /** #568: comprovante-fonte (OCR); null = documento sem anexo (lançamento manual). */
  attachment: DocumentAttachment | null
}>

export type DocumentSummary = Readonly<{
  id: string
  status: DocumentStatus
  documentNumber: string | null
  type: DocumentType | null
  supplierRef: string | null
  netValueCents: string | null
  /** Enriquecido pela 012/#47 (FIN-LIST-DTO): série, bruto, forma de pagamento, contrato, version. */
  series: string | null
  grossValueCents: string | null
  paymentMethod: PaymentMethod | null
  contractRef: string | null
  version: number
  dueDate: string | null
  /** YYYY-MM-DD (#163); null quando não informado */
  issueDate: string | null
}>

export type DocumentListResponse = Readonly<{
  items: readonly DocumentSummary[]
  page: number
  pageSize: number
  total: number
}>

export type ListPayableTitlesInput = Readonly<{
  status?: DocumentStatus
  type?: string
  supplierRef?: string
  dueFrom?: string
  dueTo?: string
  /** CAS-43: emissão do documento (filhos herdam), janela inclusiva */
  issuedFrom?: string
  issuedTo?: string
  page: number
  pageSize: number
}>
export type PayableTitleItem = Readonly<{
  payableId: string
  documentId: string
  documentNumber: string | null
  series: string | null
  type: DocumentType | null
  /** Parent (líquido) | Child (retenção) */
  kind: PayableKind
  retentionType: RetentionType | null
  valueCents: string
  dueDate: string
  status: DocumentStatus
  supplierRef: string | null
  contractRef: string | null
  /** data da baixa (core-api#231); null até pago */
  paidAt: string | null
  /** #229: derivados do documento pai (paridade com o grid por documento). */
  issueDate: string | null
  paymentMethod: PaymentMethod | null
  version: number
  grossValueCents: string | null
  netValueCents: string | null
}>
export type PayableTitleListResponse = Readonly<{
  items: readonly PayableTitleItem[]
  page: number
  pageSize: number
  total: number
}>

/**
 * #536: contagem agregada por status (chips) — 1 request. `byStatus` = breakdown dos títulos (Open/Approved/
 * Paid/Reconciled…); `draft` = documentos Rascunho; `total` = total de títulos.
 */
export type PayableCountsInput = Readonly<{
  supplierRef?: string
  dueFrom?: string
  dueTo?: string
  /** CAS-43: mesmo recorte da lista */
  issuedFrom?: string
  issuedTo?: string
  type?: string
}>
export type PayableCounts = Readonly<{
  total: number
  draft: number
  byStatus: Readonly<Record<string, number>>
}>
