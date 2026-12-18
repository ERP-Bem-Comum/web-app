/**
 * Derivação PURA do grid de Contas a Pagar (§XI: lógica fora da view; sem React). Mapeia a lista REAL
 * (`DocumentListResponse`) → estado da tela (loading/empty/error/ready) + linhas + paginação. DTO
 * enriquecido pela 012/#47: Tipo/Documento/Fornecedor/Contrato/Forma/Vencimento/Bruto/Líquido/Status +
 * version. (Só `Emissão` segue gated — depende do detalhe, core-api#95.) Money via `data/money`.
 */
import type { Result } from '#shared/primitives/result.ts'
import { normalizeCnpj, maskCnpj as maskCnpjDoc, maskCpf as maskCpfDoc } from '#shared/document/cnpj.ts'
import { centsToBRL } from '#modules/financial/client/data/money.ts'
import { financialErrorTag } from '#modules/financial/client/data/helpers/financial-error-tag.ts'
import type { FinancialError } from '#modules/financial/client/data/repository/financial-error.ts'
import type {
  DocumentListResponse,
  DocumentStatus,
  DocumentType,
  DocumentSummary,
  DocumentDetail,
  DocumentAttachment,
  RetentionType,
  PaymentMethod,
  PayableKind,
  PayableTitleItem,
  PayableTitleListResponse,
} from '#modules/financial/client/data/model/document.model.ts'

// Re-export p/ as views (ui) tiparem sem importar de client/data (boundary §I).
export type {
  DocumentStatus,
  DocumentType,
  DocumentAttachment,
  RetentionType,
} from '#modules/financial/client/data/model/document.model.ts'

// Resolve o nome do fornecedor a partir do `supplierRef` (o DTO da lista só traz o id). Vem do binding
// (mapa dos Fornecedores já carregados). Mantém a view-model pura/testável.
export type ResolveSupplier = (ref: string | null) => string

// Tipo do parceiro — pinta o avatar pela regra de cor (Fornecedor=azul · Colaborador=âmbar ·
// Financiador=verde · ACT=laranja). Resolver OPCIONAL (aditivo: sem ele, `supplierKind` = null).
export type PartnerKind = 'supplier' | 'collaborator' | 'financier' | 'act'
export type ResolveSupplierKind = (ref: string | null) => PartnerKind | null
// CNPJ do favorecido (sublinha da coluna Fornecedor, padrão do grid de Contratos). Resolver OPCIONAL.
export type ResolveSupplierDoc = (ref: string | null) => string | null
// Número do contrato a partir do `contractRef` (uuid). Resolver OPCIONAL (vem do contracts-map).
export type ResolveContract = (ref: string | null) => string | null

export type GridRow = Readonly<{
  id: string
  documentId: string // #201: id do documento (= id em modo doc; documentId do título em modo título) p/ o drawer
  type: string
  documentNumber: string
  series: string | null // sublinha "série …" da coluna Documento (Figma); null = sem série
  supplier: string
  supplierKind: PartnerKind | null
  supplierDoc: string | null // CNPJ já mascarado (ex.: "37.364.305/0001-92") ou null
  contract: string // número do contrato vinculado ("0003/2026") ou "—"
  paymentMethod: PaymentMethod | null // forma de pagamento (a view traduz via i18n)
  emissao: string // data de emissão (#163), DD/MM/YYYY; "—" quando não informada
  pagamento: string // data da baixa (core-api#231), DD/MM/YYYY; "—" enquanto não pago / backend não expõe
  gross: string // valor bruto formatado (BRL) ou "—"
  grossCents: string | null // bruto em centavos p/ o somatório da seleção
  due: string
  /**
   * Vencimento CRU (YYYY-MM-DD), do jeito que o backend mandou. Existe porque `due` é texto de tela
   * (DD/MM/YYYY, ou "—") e comparar datas re-parseando string formatada é como se erra fuso e ordem.
   * A remessa precisa comparar de verdade: pagamento no passado não pode ser transmitido.
   */
  dueIso: string | null
  net: string
  netCents: string | null // líquido em centavos p/ o somatório da seleção (formatação fica fora)
  version: number // optimistic lock — p/ ações inline (Mudar Status em massa)
  status: DocumentStatus
  // #201/#229: a linha é um título-FILHO de retenção (imposto). Distinto de "forma = Guia de Recolhimento",
  // que um documento comum também pode ter. A remessa (specs/101) precisa da diferença: o filho de retenção
  // não é pagável pela VAN — o pré-voo do core-api é por DOCUMENTO e emite o pagamento ao FORNECEDOR.
  isRetentionChild: boolean
}>

/** Mascara CNPJ (14 alfanum. Serpro/2026) / CPF (11) p/ exibição; null se vazio, ou o original se tamanho ≠. */
export const maskCnpj = (doc: string | null): string | null => {
  if (doc === null) return null
  const normalized = normalizeCnpj(doc)
  if (normalized === '') return null
  if (normalized.length === 14) return maskCnpjDoc(doc)
  if (normalized.length === 11) return maskCpfDoc(doc)
  return doc
}

export type PageInfo = Readonly<{
  page: number
  pageSize: number
  total: number
  rangeLabel: string // ex.: "1–12 de 47"
  hasPrev: boolean
  hasNext: boolean
}>

export type ListState =
  | Readonly<{ tag: 'loading' }>
  | Readonly<{ tag: 'error'; errorTag: string }>
  | Readonly<{ tag: 'empty' }>
  | Readonly<{ tag: 'ready'; rows: readonly GridRow[]; page: PageInfo }>

// Colunas (Figma 205-638), enriquecidas pela 012/#47: + Contrato, Forma de Pagamento, Emissão, Bruto.
// `Emissão` (#163) já vem na lista (issueDate); "—" quando o documento não a informou.
// `locked` (spec 129): coluna que o seletor de colunas NÃO esconde — Documento identifica a linha e
// Status diz em que pé ela está; sem as duas, a linha deixa de ser legível.
export const COLUMNS = [
  { key: 'type', labelTag: 'financial.list.col.type', align: 'left', locked: false },
  { key: 'documentNumber', labelTag: 'financial.list.col.documentNumber', align: 'left', locked: true },
  { key: 'supplier', labelTag: 'financial.list.col.supplier', align: 'left', locked: false },
  { key: 'contract', labelTag: 'financial.list.col.contract', align: 'left', locked: false },
  { key: 'paymentMethod', labelTag: 'financial.list.col.paymentMethod', align: 'left', locked: false },
  { key: 'emissao', labelTag: 'financial.list.col.emissao', align: 'left', locked: false },
  { key: 'due', labelTag: 'financial.list.col.due', align: 'left', locked: false },
  { key: 'pagamento', labelTag: 'financial.list.col.pagamento', align: 'left', locked: false },
  { key: 'gross', labelTag: 'financial.list.col.gross', align: 'right', locked: false },
  { key: 'net', labelTag: 'financial.list.col.net', align: 'right', locked: false },
  { key: 'status', labelTag: 'financial.list.col.status', align: 'left', locked: true },
] as const

export type ColumnKey = (typeof COLUMNS)[number]['key']

// Chips de status (Figma) — filtram a lista pelo `status` real do backend (Draft/Open/Approved → PT).
// `status: null` = "Todos" (sem filtro). `filterable: false` = estado que o backend ainda NÃO produz
// (Transmitido/Recusado/Pago/Conciliado, Fatia 1 só tem 3) → chip desabilitado (chrome honesto).
// Contador real só aparece no chip ATIVO (= total da consulta filtrada); a lista é paginada no servidor.
/**
 * `filterable` continua no tipo mesmo com todos os chips habilitados hoje (specs/101 S3 destravou os dois
 * que faltavam): é o mecanismo de "chrome honesto" do grid — um status novo que o backend ainda não filtre
 * nasce desabilitado em vez de mentir. Tipado como `boolean`, não como literal, para o guard sobreviver.
 */
export type StatusChip = Readonly<{
  key: string
  labelTag: string
  status: DocumentStatus | null
  filterable: boolean
}>

export const STATUS_CHIPS: readonly StatusChip[] = [
  { key: 'todos', labelTag: 'financial.list.chip.todos', status: null, filterable: true },
  { key: 'rascunho', labelTag: 'financial.list.chip.rascunho', status: 'Rascunho', filterable: true },
  { key: 'aberto', labelTag: 'financial.list.chip.aberto', status: 'Aberto', filterable: true },
  { key: 'aprovado', labelTag: 'financial.list.chip.aprovado', status: 'Aprovado', filterable: true },
  // specs/101 S3: DESTRAVADOS. A geração da remessa produz Transmitido de verdade, e o `/payable-titles`
  // sempre aceitou `Transmitted`/`Refused` no filtro. Deixá-los desabilitados agora seria pior que antes:
  // o operador teria títulos JÁ ENVIADOS ao banco sem conseguir enxergá-los — e retransmitir é pagar duas
  // vezes (armadilha 4 do levantamento do CNAB).
  {
    key: 'transmitido',
    labelTag: 'financial.list.chip.transmitido',
    status: 'Transmitido',
    filterable: true,
  },
  { key: 'recusado', labelTag: 'financial.list.chip.recusado', status: 'Recusado', filterable: true },
  { key: 'pago', labelTag: 'financial.list.chip.pago', status: 'Pago', filterable: true },
  { key: 'conciliado', labelTag: 'financial.list.chip.conciliado', status: 'Conciliado', filterable: true },
]

// ── Filtros avançados ("Adicionar filtro", estilo do mock) ────────────────────
// Só as dimensões com filtro REAL no backend (server-side, combinam com os status chips): Vencimento
// (dueFrom/dueTo), Emissão (issuedFrom/issuedTo, #163), Tipo (type) e Fornecedor (supplierRef). As demais
// do protótipo (Nº doc, CNPJ/CPF, Competência, Valor, Contrato, Programa) seguem DESCARTADAS por ora —
// voltam quando o backend expor (core-api#164) e o cliente exigir.
export type FilterDimId = 'vencimento' | 'emissao' | 'tipo' | 'fornecedor'
export type FilterTypeTag = 'TEXTO' | 'PERÍODO' | 'VALOR' | 'LISTA' | 'BUSCA'
export type FilterDim = Readonly<{
  id: FilterDimId
  labelTag: string
  groupTag: string
  typeTag: FilterTypeTag
  enabled: boolean // true = filtra de verdade (server-side); false = chrome até o backend
}>

export const FILTER_DIMS: readonly FilterDim[] = [
  {
    id: 'vencimento',
    labelTag: 'financial.list.filter.dim.vencimento',
    groupTag: 'financial.list.filter.group.datas',
    typeTag: 'PERÍODO',
    enabled: true,
  },
  {
    id: 'emissao',
    labelTag: 'financial.list.filter.dim.emissao',
    groupTag: 'financial.list.filter.group.datas',
    typeTag: 'PERÍODO',
    enabled: true, // #163 — issuedFrom/issuedTo
  },
  {
    id: 'tipo',
    labelTag: 'financial.list.filter.dim.tipo',
    groupTag: 'financial.list.filter.group.classificacao',
    typeTag: 'LISTA',
    enabled: true,
  },
  {
    id: 'fornecedor',
    labelTag: 'financial.list.filter.dim.fornecedor',
    groupTag: 'financial.list.filter.group.classificacao',
    typeTag: 'BUSCA',
    enabled: true,
  },
]

// Ordem dos grupos no menu (espelha o mock; só os grupos com dimensão ativa).
export const FILTER_GROUPS = [
  'financial.list.filter.group.datas',
  'financial.list.filter.group.classificacao',
] as const

// Tipos de documento p/ o filtro "Tipo" (LISTA). Espelha DocumentType do model.
export const DOCUMENT_TYPE_OPTIONS: readonly DocumentType[] = [
  'NFS-e',
  'DANFE',
  'RPA',
  'Fatura',
  'Boleto',
  'Recibo',
  'Imposto',
]

// #201: o filtro "Tipo" do grid por título inclui os tipos dos FILHOS (impostos). Documento → server-side
// (documentType); imposto → CLIENT-SIDE na página (o /payable-titles não filtra por retentionType ainda —
// core-api#229). `TipoFilter` = tipo de documento OU de imposto.
export const RETENTION_TYPE_OPTIONS: readonly RetentionType[] = ['IRRF', 'ISS', 'INSS', 'CSRF']
export type TipoFilter = DocumentType | RetentionType
const RETENTION_TIPO_SET: ReadonlySet<string> = new Set(RETENTION_TYPE_OPTIONS)
export const isRetentionTipo = (tipo: string | undefined): tipo is RetentionType =>
  tipo !== undefined && RETENTION_TIPO_SET.has(tipo)

// Filtro de Tipo — CLIENT-SIDE (página carregada), como a busca rápida. Vale para os DOIS lados, e a
// simetria é o ponto: a linha só fica se o tipo DELA for o escolhido.
//
// ⚠️ Antes o tipo de documento passava direto, delegando ao servidor. Mas o `/payable-titles` filtra por
// DOCUMENTO e devolve todos os títulos dele — inclusive os filhos de retenção, cuja linha exibe o tipo do
// IMPOSTO (`type: childRetention ?? it.type`). Resultado: escolher "NFS-e" trazia IRRF/CSRF na tabela,
// enquanto escolher "IRRF" acertava — porque só o lado do imposto filtrava aqui. O servidor continua
// filtrando (o `documentType` ainda vai na query, e é ele que reduz a PÁGINA); esta passada só remove os
// filhos que vieram de carona com o pai.
export const filterRowsByTipo = (
  rows: readonly GridRow[],
  tipo: TipoFilter | undefined,
): readonly GridRow[] => (tipo === undefined ? rows : rows.filter((r) => r.type === tipo))

// Busca rápida (campo do topo) — filtra as linhas DA PÁGINA carregada por fornecedor / número / CNPJ.
// ⚠️ É client-side: só enxerga a página atual (busca server-side cross-página = core-api#167). PURA.
export const filterRowsBySearch = (rows: readonly GridRow[], query: string): readonly GridRow[] => {
  const q = query.trim().toLowerCase()
  if (q === '') return rows
  const digits = q.replace(/\D/g, '')
  return rows.filter((r) => {
    const doc = r.supplierDoc?.toLowerCase() ?? ''
    return (
      r.supplier.toLowerCase().includes(q) ||
      r.documentNumber.toLowerCase().includes(q) ||
      doc.includes(q) ||
      (digits !== '' && (r.supplierDoc?.replace(/\D/g, '') ?? '').includes(digits))
    )
  })
}

// Busca por rótulo (case-insensitive, substring) com teto — p/ o autocomplete do filtro Fornecedor
// (pode haver inúmeros; não listamos tudo num dropdown). Query vazia → primeiros `cap`. PURA.
export const filterByLabel = <T extends Readonly<{ label: string }>>(
  options: readonly T[],
  query: string,
  cap = 8,
): readonly T[] => {
  const q = query.trim().toLowerCase()
  const base = q === '' ? options : options.filter((o) => o.label.toLowerCase().includes(q))
  return base.slice(0, cap)
}

// Valores dos filtros avançados ativos (só os com backend). Vazio = sem filtro.
export type AdvancedFilters = Readonly<{
  vencimento?: Readonly<{ from?: string; to?: string }> // YYYY-MM-DD → dueFrom/dueTo
  emissao?: Readonly<{ from?: string; to?: string }> // YYYY-MM-DD → issuedFrom/issuedTo (#163)
  tipo?: TipoFilter // documento (server) ou imposto/retenção (client-side na página)
  fornecedor?: string // supplierRef (uuid)
}>

export const DASH = '—'

/** YYYY-MM-DD → DD/MM/YYYY (sem `Date` — evita recuo de fuso). */
const formatDue = (iso: string): string => {
  const p = iso.split('-')
  return p.length === 3 ? `${p[2] ?? ''}/${p[1] ?? ''}/${p[0] ?? ''}` : iso
}

const toRow = (
  it: DocumentSummary,
  resolveSupplier: ResolveSupplier,
  resolveKind?: ResolveSupplierKind,
  resolveDoc?: ResolveSupplierDoc,
  resolveContract?: ResolveContract,
): GridRow => ({
  id: it.id,
  documentId: it.id, // modo documento: a linha já é o documento
  type: it.type ?? DASH,
  documentNumber: it.documentNumber ?? DASH,
  series: it.series !== null && it.series !== '' ? it.series : null,
  supplier: resolveSupplier(it.supplierRef),
  supplierKind: resolveKind?.(it.supplierRef) ?? null,
  supplierDoc: maskCnpj(resolveDoc?.(it.supplierRef) ?? null),
  contract: it.contractRef !== null ? (resolveContract?.(it.contractRef) ?? it.contractRef) : DASH,
  paymentMethod: it.paymentMethod,
  emissao: it.issueDate !== null && it.issueDate !== '' ? formatDue(it.issueDate) : DASH, // #163
  pagamento: DASH, // modo documento (desligado): summary não traz paidAt — só o título resolve
  gross: it.grossValueCents !== null && it.grossValueCents !== '' ? centsToBRL(it.grossValueCents) : DASH,
  grossCents: it.grossValueCents,
  due: it.dueDate !== null && it.dueDate !== '' ? formatDue(it.dueDate) : DASH,
  dueIso: it.dueDate !== null && it.dueDate !== '' ? it.dueDate : null,
  net: it.netValueCents !== null && it.netValueCents !== '' ? centsToBRL(it.netValueCents) : DASH,
  netCents: it.netValueCents,
  isRetentionChild: false, // modo documento: a linha é o documento inteiro, nunca um filho de retenção
  version: it.version,
  status: it.status,
})

// ── Ações de status em massa (Mudar Status) — PURO ────────────────────────────
// `approve`: só linhas em "Aberto" (Aberto→Aprovado). `reopen`: só "Aprovado" (Aprovado→Aberto, undo).
// Cada alvo leva o `version` da linha (optimistic lock). As demais transições não têm rota (chrome).
// `documentNumber` viaja junto e NÃO é usado na requisição: é o que permite a falha dizer QUAL linha
// falhou. Numa seleção de vinte, "algumas ações não foram concluídas" não diz ao operador onde mexer.
export type StatusTarget = Readonly<{ id: string; version: number; documentNumber: string }>
export type BulkStatusTargets = Readonly<{
  approve: readonly StatusTarget[]
  reopen: readonly StatusTarget[]
}>

export const bulkStatusTargets = (
  rows: readonly GridRow[],
  selected: ReadonlySet<string>,
): BulkStatusTargets => {
  const sel = rows.filter((r) => selected.has(r.id))
  const pick = (r: GridRow): StatusTarget => ({
    id: r.id,
    version: r.version,
    documentNumber: r.documentNumber,
  })
  return {
    approve: sel.filter((r) => r.status === 'Aberto').map(pick),
    reopen: sel.filter((r) => r.status === 'Aprovado').map(pick),
  }
}

// LEGADO (modo documento, #201 desligou): variante simples do delete. O grid title-centric usa
// `deriveTitleActionTargets` (autoritativo), que JÁ permite excluir Rascunho (descarte, #166).
// `deletable` = alvos Aberto (id + version, p/ o optimistic lock do DELETE); `draftCount` = Rascunho fora.
export type BulkDeleteTargets = Readonly<{ deletable: readonly StatusTarget[]; draftCount: number }>
export const bulkDeleteTargets = (
  rows: readonly GridRow[],
  selected: ReadonlySet<string>,
): BulkDeleteTargets => {
  const sel = rows.filter((r) => selected.has(r.id))
  return {
    deletable: sel
      .filter((r) => r.status === 'Aberto')
      .map((r) => ({ id: r.id, version: r.version, documentNumber: r.documentNumber })),
    draftCount: sel.filter((r) => r.status === 'Rascunho').length,
  }
}

// #201/#229: ações em massa no grid por TÍTULO. O ciclo de status é do TÍTULO; Aprovar é a regra que
// cascateia pai→filhos (transição do documento), assim como Reabrir/Excluir/Vencimento. Aqui derivamos os
// alvos por DOCUMENTO (dedup por documentId) a partir do `status`+`version` DA PRÓPRIA LINHA — o #229 trouxe
// o version do documento na linha, então NÃO há busca extra (sem GET /documents/:id). O backend valida
// transição inválida (ex.: filho cujo status divergiu do documento) → falha segura, sem corromper estado.
// #270: alvo do vencimento ISOLADO por título (payable). NÃO dedup por documento — cada título é independente.
export type IsolatedDueDateTarget = Readonly<{
  documentId: string
  payableId: string
  version: number
  /**
   * O vencimento que o operador tem na tela — pré-condição do CAS do core-api (ADR-0063 de lá). Sai do
   * `dueIso` da linha, o valor CRU: comparar por texto formatado seria comparar tela com banco.
   */
  expectedDueDate: string
}>

/**
 * As DUAS origens de uma baixa manual — espelha `MANUALLY_PAYABLE_STATUSES` do core-api
 * (`domain/document/document.ts:350`, ADR-0065 §6). É a mesma lista dos dois lados de propósito: o
 * backend a exporta justamente porque duas listas divergiriam em silêncio.
 *
 * - `Aprovado` — pagamento feito FORA da VAN (cheque, caixa, boleto avulso). O caminho de sempre.
 * - `Transmitido` — saiu pela VAN e o operador **conferiu no site do banco**. `Pago` continua manual
 *   (#59) porque o retorno do banco ainda não é processado: quem afirma que o dinheiro saiu é a pessoa
 *   que olhou o extrato.
 *
 * ⚠️ `Transmitido` faltava aqui, e a falta só apareceu quando o backend passou a PRODUZIR o status
 * (core-api#792): o título saía na remessa, virava `Transmitido`, e "Marcar como pago" ficava
 * desabilitado — travando justamente a etapa seguinte do fluxo que a remessa acabou de iniciar. O
 * backend aceitava; era a tela que barrava.
 *
 * ⚠️⚠️ **NÃO REMOVER `Transmitido` DESTA LISTA.** A P.O. confirmou em 25/08, sabendo que a
 * funcionalidade muda numa atualização futura: *"mantenha a baixa de forma manual autorizada para
 * títulos TRANSMITIDOS também"*. Enquanto o retorno do banco não for processado, é o operador quem
 * fecha o ciclo — e tirar isto o deixaria com o título parado, sem via de baixa, depois de o
 * pagamento já ter ido ao banco. Quando o retorno entrar (#690), a mudança vem do backend
 * (`MANUALLY_PAYABLE_STATUSES`) e esta lista a acompanha; até lá, o estado atual é o pretendido.
 */
const MANUALLY_PAYABLE: readonly DocumentStatus[] = ['Aprovado', 'Transmitido']

export const isManuallyPayable = (status: DocumentStatus): boolean => MANUALLY_PAYABLE.includes(status)

/**
 * Spec 119 / core-api#61: alvo de um DESFAZIMENTO — por TÍTULO, sem dedup por documento (o backend
 * desfaz título a título, e irmãos do mesmo documento seguem cada um o seu ciclo). `documentNumber`,
 * `supplier` e `pagamento` existem para o modal LISTAR o que vai voltar, antes de confirmar.
 */
export type UndoTarget = Readonly<{
  documentId: string
  payableId: string
  version: number
  documentNumber: string
  supplier: string
  pagamento: string
}>

/**
 * Spec 119 (P.O., 19/10): o documento JÁ teve baixa desfeita? Se sim, o "Voltar para
 * edição" não age direto: abre o alerta reforçado — o título já foi pago antes, e o pagamento
 * pode ter acontecido no banco. PURA: recebe os tipos de evento da trilha, não a trilha inteira.
 */
const UNDO_EVENTS: ReadonlySet<string> = new Set(['ManualPaymentUndone'])
export const hadUndoInHistory = (eventTypes: readonly string[]): boolean =>
  eventTypes.some((type) => UNDO_EVENTS.has(type))

export type TitleActionTargets = Readonly<{
  approve: readonly StatusTarget[] // documentos distintos com título Aberto (Aprovar cascateia)
  reopen: readonly StatusTarget[] // documentos com título Aprovado
  // Spec 119: só títulos Pago (conciliado desfaz a conciliação antes, no módulo de Conciliação).
  undoPayment: readonly UndoTarget[]
  deletable: readonly StatusTarget[] // Rascunho (descarte) + Aberto (hard-delete) — ambos canceláveis (#166)
  draftCount: number // rascunhos "ignorados" — 0 desde #166 (rascunho agora É excluível)
  // #270: vencimento por TÍTULO (Aberto ou Aprovado), isolado — por payable (sem dedup por documento).
  dueEditable: readonly IsolatedDueDateTarget[]
  dueBlockedCount: number // selecionados fora de Aberto/Aprovado (ex.: Pago, Rascunho) — aviso no modal
}>
export const deriveTitleActionTargets = (
  rows: readonly GridRow[],
  selected: ReadonlySet<string>,
): TitleActionTargets => {
  const sel = rows.filter((r) => selected.has(r.id))
  // Dedup por documento: vários títulos do mesmo doc → 1 alvo (id=documentId, version do doc).
  const dedupByDoc = (subset: readonly GridRow[]): StatusTarget[] => {
    const seen = new Set<string>()
    const out: StatusTarget[] = []
    for (const r of subset) {
      if (seen.has(r.documentId)) continue
      seen.add(r.documentId)
      out.push({ id: r.documentId, version: r.version, documentNumber: r.documentNumber })
    }
    return out
  }
  const aberto = dedupByDoc(sel.filter((r) => r.status === 'Aberto'))
  // #166: rascunho (Draft) também é excluível (descarte — não tem títulos-filho). O core-api trata Draft
  // no MESMO DELETE /documents/:id (cancelDocument → cancelDraft). Antes o front bloqueava por engano.
  const rascunho = dedupByDoc(sel.filter((r) => r.status === 'Rascunho'))
  // #270: vencimento é por TÍTULO isolado — NÃO dedup por documento; um alvo por payable selecionado.
  //
  // Aberto E APROVADO (VAN/specs/101): o backend sempre permitiu os dois
  // (`update-payable-due-date.ts` — "vale em Open E Approved", mesma latitude do editMetadata #165) e
  // era só o front que barrava. A restrição virou impeditivo real com a remessa: uma remessa é de UM
  // dia só (`remittance-mixed-payment-dates`), então alinhar os vencimentos é pré-requisito para gerar
  // — e é justamente em Aprovado que o título está pronto para entrar no lote.
  // ⚠️ Exige `dueIso`: sem vencimento atual não há pré-condição a declarar, e o core-api recusaria o
  // CAS. Título sem vencimento cai no `dueBlockedCount` e o modal avisa, em vez de falhar na chamada.
  const selDueEditableRows = sel.filter(
    (r) => (r.status === 'Aberto' || r.status === 'Aprovado') && r.dueIso !== null,
  )
  const toUndo = (r: GridRow): UndoTarget => ({
    documentId: r.documentId,
    payableId: r.id,
    version: r.version,
    documentNumber: r.documentNumber,
    supplier: r.supplier,
    pagamento: r.pagamento,
  })
  return {
    approve: aberto,
    reopen: dedupByDoc(sel.filter((r) => r.status === 'Aprovado')),
    undoPayment: sel.filter((r) => r.status === 'Pago').map(toUndo),
    deletable: [...rascunho, ...aberto],
    draftCount: 0, // #166: rascunho agora É excluível → nada "ignorado" no modal
    dueEditable: selDueEditableRows.map((r) => ({
      documentId: r.documentId,
      payableId: r.id,
      version: r.version,
      // Não-nulo garantido pelo filtro acima; o `?? ''` existe só para o compilador, e um vazio aqui
      // seria recusado na borda (`DateSchema`) antes de virar requisição.
      expectedDueDate: r.dueIso ?? '',
    })),
    dueBlockedCount: sel.length - selDueEditableRows.length,
  }
}

/** Soma (BRL) de um campo de centavos das linhas selecionadas — PURA (Intl fica no `centsToBRL`). */
const sumSelectedCentsBRL = (
  rows: readonly GridRow[],
  selected: ReadonlySet<string>,
  pick: (r: GridRow) => string | null,
): string => {
  const total = rows.reduce((acc, r) => {
    const cents = pick(r)
    if (!selected.has(r.id) || cents === null || cents === '') return acc
    const n = Number(cents)
    return Number.isFinite(n) ? acc + n : acc
  }, 0)
  return centsToBRL(String(total))
}

/** Soma do LÍQUIDO das linhas selecionadas (BRL). */
export const sumSelectedNetBRL = (rows: readonly GridRow[], selected: ReadonlySet<string>): string =>
  sumSelectedCentsBRL(rows, selected, (r) => r.netCents)

/** Soma do BRUTO das linhas selecionadas (BRL). */
export const sumSelectedGrossBRL = (rows: readonly GridRow[], selected: ReadonlySet<string>): string =>
  sumSelectedCentsBRL(rows, selected, (r) => r.grossCents)

export const buildRows = (
  items: readonly DocumentSummary[],
  resolveSupplier: ResolveSupplier,
  resolveKind?: ResolveSupplierKind,
  resolveDoc?: ResolveSupplierDoc,
  resolveContract?: ResolveContract,
): readonly GridRow[] =>
  items.map((it) => toRow(it, resolveSupplier, resolveKind, resolveDoc, resolveContract))

export const pageInfo = (page: number, pageSize: number, total: number): PageInfo => {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  return {
    page,
    pageSize,
    total,
    rangeLabel: `${String(from)}–${String(to)} de ${String(total)} títulos`,
    hasPrev: page > 1,
    hasNext: to < total,
  }
}

// ── Detalhe do documento (drawer — onda 2) ────────────────────────────────────
export type RetentionLine = Readonly<{ type: RetentionType; value: string }>
export type DetailPayableView = Readonly<{
  id: string
  isParent: boolean
  retentionType: RetentionType | null
  value: string
  status: DocumentStatus
}>
// #95/#147 — Categorização do drawer (Plano Orçamentário). Cada campo já resolvido p/ NOME (ou "—").
export type CategorizationView = Readonly<{
  costCenter: string
  category: string
  subcategory: string
  program: string
  budgetPlan: string
}>

// Nó de categoria da taxonomia (#200). `parentId !== null` = subcategoria (folha de uma categoria-pai).
export type CategoryNode = Readonly<{ name: string; parentId: string | null }>

// Resolvers de ref→nome injetados pelo binding (mantêm a view-model PURA/testável). Cada um devolve
// `null` quando não encontra a ref. `categoryNode` é lookup por id (usado 2x: folha e pai na cascata).
export type CategorizationResolvers = Readonly<{
  costCenter: (ref: string) => string | null
  categoryNode: (ref: string) => CategoryNode | null
  program: (ref: string) => string | null
  budgetPlan: (ref: string) => string | null
}>

export type DocumentDetailView = Readonly<{
  id: string
  type: string
  documentNumber: string
  status: DocumentStatus
  supplier: string
  supplierDoc: string | null // CNPJ mascarado do favorecido (sublinha do Fornecedor no drawer)
  emissao: string // data de emissão (#163), DD/MM/YYYY; "—" quando não informada
  due: string
  gross: string
  net: string
  paymentMethod: PaymentMethod | null
  paymentDetail: string | null // #273: complemento da forma (linha digitável / id de cartão / ref de câmbio); null quando não há
  description: string
  categorization: CategorizationView // #95/#147: Centro de Custo / Categoria / Subcategoria / Programa / Plano
  retentions: readonly RetentionLine[]
  // Total das retenções (soma dos filhos), formatado em BRL. `null` quando não há retenção.
  // No drawer aparece numa linha única destacada em vermelho (mock): "− Retenções (IRRF, INSS, ISS)".
  retentionsTotal: string | null
  payables: readonly DetailPayableView[]
  // #568: comprovante-fonte (OCR); null = documento sem anexo. O drawer mostra um chip com o `fileName`.
  attachment: DocumentAttachment | null
}>

// Rótulo i18n do complemento da forma (espelha o create). null = forma sem complemento tipado.
export const paymentComplementLabelTag = (method: PaymentMethod | null): string | null => {
  switch (method) {
    case 'Boleto':
      return 'financial.create.payMethod.boletoLabel'
    case 'CartaoCorporativo':
      return 'financial.create.payMethod.cardLabel'
    case 'Cambio':
      return 'financial.create.payMethod.currencyLabel'
    case 'Outro':
      return 'financial.create.payMethod.freeLabel'
    case 'PIX':
    case 'TED':
    case 'TransferenciaBancaria':
    case 'GuiaRecolhimento':
    case null:
      return null
  }
}

/** Soma (centavos) dos títulos-filho de retenção → BRL formatado; `null` quando não há retenção. PURA. */
const sumRetentionsBRL = (payables: DocumentDetail['payables']): string | null => {
  const children = payables.filter((p) => p.kind === 'Child' && p.retentionType !== null)
  if (children.length === 0) return null
  const totalCents = children.reduce(
    (s, p) => s + Number.parseInt(p.valueCents !== '' ? p.valueCents : '0', 10),
    0,
  )
  return centsToBRL(String(totalCents))
}

/**
 * Status efetivo do documento no drawer — o GET /:id devolve o status CRU do agregado (ex.: `Aprovado`)
 * porque o backend não propaga pagamento/conciliação ao documento; sem isto o "Status atual" diverge do
 * título logo abaixo (P.O.: "dois status diferentes"). Regra (P.O.): reflete o título PAI (o documento em
 * si); o status dos FILHOS (guias de retenção ISS/IRRF/…) NÃO conta — uma retenção ainda só `Pago` não
 * impede o documento de aparecer `Conciliado`. Sem título-pai → mantém o status cru do documento. PURA.
 */
export const deriveDetailStatus = (
  docStatus: DocumentStatus,
  payables: readonly { status: DocumentStatus; kind: PayableKind }[],
): DocumentStatus => payables.find((p) => p.kind === 'Parent')?.status ?? docStatus

/**
 * #95/#147 — Resolve as refs de categorização do documento p/ NOMES (Plano Orçamentário do drawer). PURA.
 * A FOLHA é `subcategoryRef ?? categoryRef` (#502 S1: docs novos carimbam a subcategoria em campo próprio;
 * docs antigos dobravam a folha em `categoryRef`) — a MESMA decodificação por `parentId` cobre os dois:
 * folha com `parentId` → Categoria = nome do PAI e Subcategoria = nome da folha; folha sem `parentId` →
 * Categoria = nome da folha e Subcategoria = "—" (espelha a cascata do Lançar Documento). Cada linha degrada
 * para "—" quando a ref é `null` OU não resolve (front-first tolerante). `budgetPlan` fica "—" enquanto não
 * há fonte de planos no front (budget-plans pende de core-api#113).
 */
export const resolveCategorization = (
  d: Pick<
    DocumentDetail,
    'costCenterRef' | 'categoryRef' | 'subcategoryRef' | 'programRef' | 'budgetPlanRef'
  >,
  r?: CategorizationResolvers,
): CategorizationView => {
  const costCenter = d.costCenterRef !== null ? (r?.costCenter(d.costCenterRef) ?? null) : null
  const program = d.programRef !== null ? (r?.program(d.programRef) ?? null) : null
  const budgetPlan = d.budgetPlanRef !== null ? (r?.budgetPlan(d.budgetPlanRef) ?? null) : null
  const leafRef = d.subcategoryRef ?? d.categoryRef
  const leaf = leafRef !== null ? (r?.categoryNode(leafRef) ?? null) : null
  let category: string | null = null
  let subcategory: string | null = null
  if (leaf !== null) {
    if (leaf.parentId !== null) {
      // Folha COM pai → é subcategoria; a categoria é o nome do pai (resolvido por outro lookup).
      category = r?.categoryNode(leaf.parentId)?.name ?? null
      subcategory = leaf.name
    } else {
      // Folha SEM pai → é a própria categoria (top-level); não há subcategoria.
      category = leaf.name
    }
  }
  return {
    costCenter: costCenter ?? DASH,
    category: category ?? DASH,
    subcategory: subcategory ?? DASH,
    program: program ?? DASH,
    budgetPlan: budgetPlan ?? DASH,
  }
}

/** DocumentDetail (GET /:id) → view do drawer. PURA. Resolve nome + CNPJ do fornecedor pelos resolvers. */
export const mapDocumentDetail = (
  d: DocumentDetail,
  resolveSupplier: ResolveSupplier,
  resolveDoc?: ResolveSupplierDoc,
  catResolvers?: CategorizationResolvers,
): DocumentDetailView => ({
  id: d.id,
  type: d.type ?? DASH,
  documentNumber: d.documentNumber ?? DASH,
  // Status efetivo (consistente com o grid e com o título): deriva Conciliado quando aplicável.
  status: deriveDetailStatus(d.status, d.payables),
  supplier: resolveSupplier(d.supplierRef),
  supplierDoc: maskCnpj(resolveDoc?.(d.supplierRef) ?? null),
  emissao: d.issueDate !== null && d.issueDate !== '' ? formatDue(d.issueDate) : DASH, // #163
  due: d.dueDate !== null && d.dueDate !== '' ? formatDue(d.dueDate) : DASH,
  gross: d.grossValueCents !== null && d.grossValueCents !== '' ? centsToBRL(d.grossValueCents) : DASH,
  net: d.netValueCents !== null && d.netValueCents !== '' ? centsToBRL(d.netValueCents) : DASH,
  paymentMethod: d.paymentMethod,
  paymentDetail: d.paymentDetail, // #273: complemento da forma (espelha o create)
  description: d.description ?? '',
  categorization: resolveCategorization(d, catResolvers), // #95/#147: refs → nomes (Plano Orçamentário)
  retentions: d.payables.flatMap((p) =>
    p.kind === 'Child' && p.retentionType !== null
      ? [{ type: p.retentionType, value: centsToBRL(p.valueCents) }]
      : [],
  ),
  retentionsTotal: sumRetentionsBRL(d.payables),
  payables: d.payables.map((p) => ({
    id: p.id,
    isParent: p.kind === 'Parent',
    retentionType: p.retentionType,
    value: centsToBRL(p.valueCents),
    status: p.status,
  })),
  attachment: d.attachment, // #568: passthrough (null = sem anexo)
})

// ── Exportar (client-side, padrão Contratos) ──────────────────────────────────
// CAS-41: cabeçalho e células DERIVADOS do `COLUMNS` — o CSV tinha 7 colunas fixas enquanto o grid tinha
// 11 (faltavam Contrato, Forma de pagamento, Emissão e Bruto). Coluna nova no grid entra no CSV sozinha; o
// `switch` exaustivo em `csvCellOf` faz o typecheck cobrar a célula dela.
// CAS-42: é o `COLUMNS` INTEIRO, nunca o recorte do seletor de colunas — esconder uma coluna é preferência
// de leitura da tela, não um corte no arquivo exportado.
// Mantém a linha de TOTAL do Líquido ao final. Tudo derivado das linhas que o cliente já tem.

/** Texto da célula do CSV para uma coluna do grid — o mesmo dado da tela, sem a decoração visual. */
const csvCellOf = (r: GridRow, key: ColumnKey, t: (key: string) => string): string => {
  switch (key) {
    case 'type':
      return r.type
    case 'documentNumber':
      return r.documentNumber
    case 'supplier':
      return r.supplier
    case 'contract':
      return r.contract
    case 'paymentMethod':
      return r.paymentMethod !== null ? t(`financial.paymentMethod.${r.paymentMethod}`) : DASH
    case 'emissao':
      return r.emissao
    case 'due':
      return r.due
    case 'pagamento':
      return r.pagamento
    case 'gross':
      return r.gross
    case 'net':
      return r.net
    case 'status':
      return r.status
  }
}

/**
 * Monta o CSV (`;`) das linhas recebidas, com TODAS as colunas do grid, + linha de total do Líquido — PURO.
 * `t` resolve os rótulos (cabeçalho e forma de pagamento) pelo mesmo catálogo da tela. Escapa aspas (RFC 4180).
 */
export const buildDocumentsCsv = (rows: readonly GridRow[], t: (key: string) => string): string => {
  const cell = (v: string): string => `"${v.replace(/"/g, '""')}"`
  const header = COLUMNS.map((c) => t(c.labelTag)).join(';')
  const lines = rows.map((r) => COLUMNS.map((c) => cell(csvCellOf(r, c.key, t))).join(';'))
  // Total do Líquido = soma dos centavos das linhas exportadas (ignora linhas sem valor).
  const totalCents = rows.reduce(
    (acc, r) => acc + (r.netCents !== null ? Number.parseInt(r.netCents, 10) || 0 : 0),
    0,
  )
  const totalRow = COLUMNS.map((c) => {
    if (c.key === 'supplier') return `Total (${String(rows.length)} títulos)`
    if (c.key === 'net') return centsToBRL(String(totalCents))
    return ''
  })
    .map(cell)
    .join(';')
  return [header, ...lines, totalRow].join('\n')
}

/** Carimbo YYYY-MM-DD p/ o nome do arquivo. O relógio mora na view-model (não na view — §XI). */
export const exportFileStamp = (): string => new Date().toISOString().slice(0, 10)

/** Deriva o estado da tela a partir do resultado da query (que devolve um `Result`). PURA. */
export const deriveListState = (args: {
  isLoading: boolean
  data: Result<DocumentListResponse, FinancialError> | undefined
  resolveSupplier: ResolveSupplier
  resolveKind?: ResolveSupplierKind
  resolveDoc?: ResolveSupplierDoc
  resolveContract?: ResolveContract
}): ListState => {
  const { isLoading, data, resolveSupplier, resolveKind, resolveDoc, resolveContract } = args
  if (isLoading || data === undefined) return { tag: 'loading' }
  if (!data.ok) return { tag: 'error', errorTag: financialErrorTag(data.error) }
  if (data.value.items.length === 0) return { tag: 'empty' }
  return {
    tag: 'ready',
    rows: buildRows(data.value.items, resolveSupplier, resolveKind, resolveDoc, resolveContract),
    page: pageInfo(data.value.page, data.value.pageSize, data.value.total),
  }
}

// ── #201-fix: rascunho (Draft) no grid title-centric ─────────────────────────────────────────────────
// Rascunho NÃO gera títulos-filho (core-api) → nunca vem do /payable-titles → some do grid. Para exibi-lo
// buscamos os documentos Draft à parte (deriveListState) e trocamos a fonte SÓ no chip "Rascunho":
//   - 'rascunho' (chip Rascunho): a fonte é os rascunhos (paginada pelo /documents?status=Draft).
//   - 'none' (Todos / demais chips): devolve `titles` intacto.
// Rascunho fica FORA do "Todos" de propósito: são muitos e parciais (OCR ingest) e soterrariam os títulos
// reais; o operador acha os inacabados pelo chip Rascunho (mesmo paradigma dos outros status).
export type DraftMergeMode = 'rascunho' | 'none'

export const mergeDraftsIntoGrid = (drafts: ListState, titles: ListState, mode: DraftMergeMode): ListState =>
  mode === 'rascunho' ? drafts : titles

// ── #201: listagem por TÍTULO (grid payable-centric: pai + filhos) — REUSA o mesmo GridRow/ListState ──
// Um título vira uma linha do grid existente. `id` = payableId (checkbox/seleção por título). Lacunas
// honestas até o backend enriquecer /payable-titles (issueDate, paymentMethod, version, bruto/líquido):
// Emissão e Forma de pagamento ficam "—"; Bruto/Líquido recebem o `valor` do título; `version` = 0.
// Órgão arrecadador de um título filho (retenção) — mesmo padrão do drawer (ISS=município/SEFIN; demais=
// Receita Federal). Recebido como resolver (o rótulo é i18n; a view-model é pura).
export type ResolveRetentionDestino = (rt: RetentionType) => string

const toTitleRow = (
  it: PayableTitleItem,
  resolveSupplier: ResolveSupplier,
  resolveDestino: ResolveRetentionDestino,
  resolveKind?: ResolveSupplierKind,
  resolveDoc?: ResolveSupplierDoc,
  resolveContract?: ResolveContract,
): GridRow => {
  // Filho (retenção): tipo = tipo do imposto; fornecedor = órgão arrecadador (igual ao drawer).
  // `childRetention` != null SÓ em filho com retenção → narrowing limpo (sem checagem redundante).
  const childRetention = it.kind === 'Child' ? it.retentionType : null
  // #229: pai exibe bruto/líquido do documento; filho (retenção) tem valor único → usa valueCents nas duas.
  const grossCents = childRetention !== null ? it.valueCents : it.grossValueCents
  const netCents = childRetention !== null ? it.valueCents : it.netValueCents
  return {
    id: it.payableId,
    documentId: it.documentId, // p/ o drawer (detalhe é por documento)
    type: childRetention ?? it.type ?? DASH,
    documentNumber: it.documentNumber ?? DASH,
    series: it.series !== null && it.series !== '' ? it.series : null,
    supplier: childRetention !== null ? resolveDestino(childRetention) : resolveSupplier(it.supplierRef),
    supplierKind: childRetention !== null ? null : (resolveKind?.(it.supplierRef) ?? null),
    supplierDoc: childRetention !== null ? null : maskCnpj(resolveDoc?.(it.supplierRef) ?? null),
    contract: it.contractRef !== null ? (resolveContract?.(it.contractRef) ?? it.contractRef) : DASH,
    // #201/#229: imposto (filho) → forma sempre Guia de Recolhimento (padrão); pai → forma real do documento.
    paymentMethod: childRetention !== null ? 'GuiaRecolhimento' : it.paymentMethod,
    // #229: emissão = do documento pai (herdada pelos filhos), date-only.
    emissao: it.issueDate !== null && it.issueDate !== '' ? formatDue(it.issueDate.slice(0, 10)) : DASH,
    // #231: data da baixa (null até pago).
    pagamento: it.paidAt !== null && it.paidAt !== '' ? formatDue(it.paidAt.slice(0, 10)) : DASH,
    // #229: pai mostra bruto/líquido do documento; filho (retenção) tem valor único → repete nas duas.
    gross: grossCents !== null && grossCents !== '' ? centsToBRL(grossCents) : DASH,
    grossCents,
    due: it.dueDate !== '' ? formatDue(it.dueDate.slice(0, 10)) : DASH, // dueDate pode vir ISO datetime
    dueIso: it.dueDate !== '' ? it.dueDate.slice(0, 10) : null,
    net: netCents !== null && netCents !== '' ? centsToBRL(netCents) : DASH,
    netCents,
    version: it.version, // #229: version do DOCUMENTO (optimistic lock) agora vem na linha
    status: it.status,
    isRetentionChild: childRetention !== null,
  }
}

export const deriveTitleListState = (args: {
  isLoading: boolean
  data: Result<PayableTitleListResponse, FinancialError> | undefined
  resolveSupplier: ResolveSupplier
  resolveDestino: ResolveRetentionDestino
  resolveKind?: ResolveSupplierKind
  resolveDoc?: ResolveSupplierDoc
  resolveContract?: ResolveContract
}): ListState => {
  const { isLoading, data, resolveSupplier, resolveDestino, resolveKind, resolveDoc, resolveContract } = args
  if (isLoading || data === undefined) return { tag: 'loading' }
  if (!data.ok) return { tag: 'error', errorTag: financialErrorTag(data.error) }
  if (data.value.items.length === 0) return { tag: 'empty' }
  return {
    tag: 'ready',
    rows: data.value.items.map((it) =>
      toTitleRow(it, resolveSupplier, resolveDestino, resolveKind, resolveDoc, resolveContract),
    ),
    page: pageInfo(data.value.page, data.value.pageSize, data.value.total),
  }
}
