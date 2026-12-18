/**
 * Contas a Pagar (grid) — estilos (vanilla-extract, só-tokens §X). Fiel ao Figma 205-638 / mock: filter-bar
 * (busca + status-chips segmented-control), grid de 6 colunas (DTO fino) com tipografia densa Inter +
 * valores mono, e bottombar (footer no padrão Contratos: paginação + Novo Documento). Marca azul do DS.
 */
import { style, styleVariants, globalStyle } from '@vanilla-extract/css'

import { vars } from '#shared/ui/tokens/index.ts'
import { brand } from '#shared/ui/brand/grid-brand.values.ts'

export const screen = style({
  display: 'flex',
  flexDirection: 'column',
  // Altura EXATA da área de conteúdo (não mínima): o `content` do shell corta o que passa (overflow
  // hidden), então quem rola é o grid, dentro do espaço que sobra (ver `gridWrap`).
  blockSize: '100%',
  paddingBlockEnd: '5rem', // espaço p/ o bottombar fixo
})

// ── Filter-bar (Figma): busca + status-chips ──────────────────────────────────
export const filterBar = style({
  display: 'flex',
  alignItems: 'center',
  gap: '0.875rem', // Figma: 14px
  // paddingInline = 28px (brand.space.xxl): recuo da MARCA, igual ao título (header do shell) e aos demais
  // grids full-bleed (Usuários etc.) → título e tabela a 28px da barra de menu, alinhados.
  paddingInline: brand.space.xxl,
  paddingBlock: vars.space.sm,
  background: vars.color.surface.default,
  // Sem régua entre a busca e a tabela (pedido P.O.) — a separação fica no header sticky do grid.
})

export const searchWrap = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  boxSizing: 'border-box',
  blockSize: '2.75rem', // 44px — mesma altura dos demais controles (padrão Contratos/Colaboradores)
  background: vars.color.surface.default,
  // Borda clareada (color-mix paperRule→paperWarm) + profundidade sobre fundo branco (kit de grid).
  border: `${vars.borderWidth.thin} solid color-mix(in srgb, ${vars.color.institutional.paperRule} 55%, ${vars.color.institutional.paperWarm})`,
  borderRadius: vars.radius.md,
  boxShadow: brand.shadow.cardDepth,
  paddingInlineStart: '2.25rem', // 36px (espaço do ícone)
  paddingInlineEnd: '0.875rem', // 14px (sem atalho ⌘K dentro do campo)
  // Ocupa TODO o espaço disponível até os chips de status (sem largura fixa) — padrão Contratos.
  flex: 1,
  minInlineSize: '14rem',
})
export const searchIcon = style({
  position: 'absolute',
  insetInlineStart: '0.625rem', // 10px
  insetBlockStart: '50%',
  transform: 'translateY(-50%)',
  display: 'inline-flex',
  color: vars.color.institutional.ink5,
  pointerEvents: 'none',
})
export const searchInput = style({
  flex: 1,
  minInlineSize: 0,
  border: 'none',
  outline: 'none',
  background: 'transparent',
  fontFamily: vars.font.family.heading, // Figma: Inter no corpo do grid
  fontSize: vars.font.size.xs, // ~12.5px
  color: vars.color.institutional.ink2,
  '::placeholder': { color: vars.color.institutional.ink5 },
})
export const kbd = style({
  marginInlineStart: vars.space.xs,
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size['2xs'],
  color: vars.color.institutional.ink5,
  background: vars.color.institutional.paperWarm,
  paddingInline: vars.space.xs,
  borderRadius: vars.radius.sm,
})

// Status-chips = segmented control no MESMO padrão do grid de Contratos (trilho paper-warm; segmento
// ativo branco "elevado"; Nunito 11px semibold; altura 30px). Agora clicáveis → filtram por status.
export const statusChips = style({
  display: 'flex',
  alignItems: 'center',
  gap: '0.125rem', // 2px (Contratos)
  padding: '0.125rem', // 2px
  background: vars.color.institutional.paperWarm,
  borderRadius: vars.radius.md,
  minInlineSize: 0,
  overflowX: 'auto',
  // Borda clareada + profundidade (kit de grid) — mesmo tratamento do grid de Contratos.
  border: `${vars.borderWidth.thin} solid color-mix(in srgb, ${vars.color.institutional.paperRule} 55%, ${vars.color.institutional.paperWarm})`,
  boxShadow: brand.shadow.cardDepth,
})
const chipBase = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.xs,
  blockSize: '2.5rem', // 40px + 2×2px do trilho = 44px (casando com busca/filtro/Contratos)
  paddingInline: '0.625rem', // 10px
  borderRadius: vars.radius.sm,
  fontFamily: vars.font.family.body, // Nunito (Contratos)
  fontSize: '0.6875rem', // 11px
  fontWeight: vars.font.weight.semibold,
  lineHeight: 1,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  border: 'none',
  background: 'transparent',
  color: vars.color.institutional.ink4,
  transition: 'background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
})
export const chip = style([
  chipBase,
  {
    ':hover': {
      background: vars.color.surface.default,
      color: vars.color.institutional.ink2,
      boxShadow: vars.shadow.card,
    },
  },
])
export const chipActive = style([
  chipBase,
  {
    background: vars.color.surface.default,
    color: vars.color.institutional.ink2,
    boxShadow: vars.shadow.card,
  },
])
// Estado que o backend ainda não produz (Transmitido/Recusado/Pago/Conciliado) → desabilitado (chrome).
export const chipDisabled = style([
  chipBase,
  {
    color: vars.color.institutional.ink5,
    cursor: 'not-allowed',
    opacity: 0.5,
  },
])
export const chipCount = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: vars.font.family.mono,
  fontSize: '0.59375rem', // 9.5px (Contratos)
  fontWeight: vars.font.weight.medium,
  minInlineSize: '1rem',
  blockSize: '1rem',
  paddingInline: '0.25rem',
  borderRadius: vars.radius.sm,
  color: vars.color.institutional.ink5,
  background: vars.color.institutional.paperWarm,
})
// Quando o chip ativo (fundo branco) carrega o contador, o badge ganha o tom paper-beige p/ contraste.
export const chipCountOnActive = style([
  chipCount,
  { color: vars.color.institutional.ink2, background: vars.color.institutional.paperBeige },
])

// Bolinha de status na chip (paridade com as chips da Conciliação) — cor = tom do badge de status.
const chipDotBase = {
  inlineSize: '0.4375rem',
  blockSize: '0.4375rem',
  borderRadius: '50%',
  flexShrink: 0,
} as const
export const chipDot = styleVariants({
  Rascunho: { ...chipDotBase, background: vars.color.status.cancelledText },
  Aberto: { ...chipDotBase, background: vars.color.status.pendingText },
  Aprovado: { ...chipDotBase, background: vars.color.status.approvedText },
  Transmitido: { ...chipDotBase, background: vars.color.status.finishedText },
  Recusado: { ...chipDotBase, background: vars.color.status.terminatedText },
  Pago: { ...chipDotBase, background: vars.color.status.activeText },
  Conciliado: { ...chipDotBase, background: vars.color.status.reconciledText },
})

// ── Filtros avançados ("Adicionar filtro", estilo do mock) ────────────────────
// Empurra o bloco de filtros para a direita da filter-bar (igual ao fbar-right do mock).
// Sem `marginInlineStart: auto`: a margem auto absorveria o espaço livre antes do flex-grow e travaria o
// crescimento da busca. Sem ela, a busca (flex:1) cresce até os chips e o bloco de filtro fica à direita.
export const fbarRight = style({ display: 'inline-flex', gap: vars.space.sm, flexShrink: 0 })
export const fltWrap = style({ position: 'relative', display: 'inline-flex' })
export const addFilterBtn = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.xs,
  blockSize: '2.75rem', // 44px — alinhado à busca/chips/Exportar
  paddingInline: '0.875rem',
  border: `${vars.borderWidth.thin} solid color-mix(in srgb, ${vars.color.institutional.paperRule} 55%, ${vars.color.institutional.paperWarm})`,
  borderRadius: vars.radius.md,
  background: vars.color.surface.default,
  boxShadow: brand.shadow.cardDepth,
  fontFamily: vars.font.family.body,
  fontSize: '0.6875rem',
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.ink2,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  ':hover': {
    background: vars.color.institutional.paperWarm,
    borderColor: vars.color.institutional.blueLine,
  },
})
// Prefixo "FILTRO" (caixa-alta, esmaecido), igual ao mock.
export const addFilterLabel = style({
  fontSize: '0.59375rem',
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: vars.color.institutional.ink5,
})
export const addFilterMenu = style({
  position: 'absolute',
  insetBlockStart: 'calc(100% + 0.375rem)',
  insetInlineEnd: 0,
  zIndex: 50,
  minInlineSize: '17rem',
  maxBlockSize: '22rem',
  overflowY: 'auto',
  paddingBlock: vars.space.xs,
  background: vars.color.surface.default,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.card,
})
export const menuGroupLabel = style({
  paddingInline: vars.space.md,
  paddingBlock: vars.space.xs,
  fontFamily: vars.font.family.body, // Nunito (marca) — grupos "Datas"/"Classificação"
  fontSize: '0.5625rem',
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: vars.color.institutional.ink5,
})
const menuItemBase = {
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.sm,
  inlineSize: '100%',
  paddingInline: vars.space.md,
  paddingBlock: '0.4375rem',
  border: 'none',
  background: 'transparent',
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  textAlign: 'start',
} as const
export const menuItem = style([
  menuItemBase,
  {
    color: vars.color.institutional.ink2,
    cursor: 'pointer',
    ':hover': { background: vars.color.institutional.blueBg },
  },
])
export const menuItemDisabled = style([
  menuItemBase,
  { color: vars.color.institutional.ink5, cursor: 'not-allowed', opacity: 0.6 },
])
export const menuItemLabel = style({ flex: 1, minInlineSize: 0 })
export const menuTypeTag = style({
  fontFamily: vars.font.family.mono,
  fontSize: '0.5rem',
  fontWeight: vars.font.weight.medium,
  letterSpacing: '0.04em',
  color: vars.color.institutional.ink5,
  background: vars.color.institutional.paperWarm,
  paddingInline: '0.3125rem',
  paddingBlock: '0.125rem',
  borderRadius: vars.radius.sm,
})
// Linha de chips de filtro ativos (abaixo da filter-bar).
export const activeFilters = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space.sm,
  // Alinhado ao título/tabela (recuo da marca, 28px).
  paddingInline: brand.space.xxl,
  paddingBlockEnd: vars.space.sm,
  background: vars.color.surface.default,
})
export const activeFiltersLabel = style({
  fontFamily: vars.font.family.body, // Nunito (marca)
  fontSize: '0.59375rem',
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: vars.color.institutional.ink5,
})
export const filterChip = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.xs,
  blockSize: '2rem',
  paddingInlineStart: '0.625rem',
  paddingInlineEnd: '0.25rem',
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.blueLine}`,
  borderRadius: vars.radius.md,
  background: vars.color.institutional.blueBg,
})
export const filterChipLabel = style({
  fontFamily: vars.font.family.body,
  fontSize: '0.6875rem',
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.blueDeep,
})
export const filterChipRange = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.xs,
  color: vars.color.institutional.ink4,
})
const chipControlBase = {
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  borderRadius: vars.radius.sm,
  background: vars.color.surface.default,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink2,
  paddingBlock: '0.125rem',
  paddingInline: '0.375rem',
} as const
export const filterChipInput = style([chipControlBase, { fontFamily: vars.font.family.mono }])
export const filterChipSelect = style([chipControlBase, { maxInlineSize: '11rem', cursor: 'pointer' }])
// Autocomplete do filtro Fornecedor (busca, não dropdown gigante).
export const filterCombo = style({ position: 'relative', display: 'inline-flex' })
export const filterChipSearch = style([
  chipControlBase,
  { inlineSize: '11rem', fontFamily: vars.font.family.body },
])
export const filterComboList = style({
  position: 'absolute',
  insetBlockStart: 'calc(100% + 0.25rem)',
  insetInlineStart: 0,
  zIndex: 60,
  minInlineSize: '14rem',
  maxBlockSize: '14rem',
  overflowY: 'auto',
  paddingBlock: vars.space.xs,
  background: vars.color.surface.default,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  borderRadius: vars.radius.md,
  boxShadow: vars.shadow.card,
})
export const filterComboItem = style({
  display: 'block',
  inlineSize: '100%',
  paddingInline: vars.space.md,
  paddingBlock: '0.375rem',
  border: 'none',
  background: 'transparent',
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink2,
  textAlign: 'start',
  cursor: 'pointer',
  ':hover': { background: vars.color.institutional.blueBg },
})
export const filterComboEmpty = style({
  paddingInline: vars.space.md,
  paddingBlock: '0.375rem',
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink5,
})
export const filterChipRemove = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  inlineSize: '1.25rem',
  blockSize: '1.25rem',
  border: 'none',
  borderRadius: vars.radius.sm,
  background: 'transparent',
  color: vars.color.institutional.blueDeep,
  fontSize: vars.font.size.sm,
  lineHeight: 1,
  cursor: 'pointer',
  ':hover': { background: vars.color.institutional.blueLine },
})
export const clearAllFilters = style({
  border: 'none',
  background: 'transparent',
  fontFamily: vars.font.family.body,
  fontSize: '0.6875rem',
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.ink4,
  cursor: 'pointer',
  ':hover': { color: vars.color.institutional.ink2, textDecoration: 'underline' },
})

// ── Visões salvas (saved views, #351) — botão + menu na filter-bar (pele igual ao "Adicionar filtro") ──
export const savedViewsWrap = style({ position: 'relative', display: 'inline-flex' })
export const savedViewsBtn = style([addFilterBtn]) // mesma pele do botão de filtro (44px, marca)
export const savedViewsMenu = style([addFilterMenu, { minInlineSize: '19rem', paddingBlock: vars.space.sm }])
// Bloco "Salvar visão atual" (input + confirmar) no topo do menu.
export const savedViewsSaveRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.xs,
  paddingInline: vars.space.md,
  paddingBlockEnd: vars.space.sm,
})
export const savedViewsNameInput = style([chipControlBase, { flex: 1, minInlineSize: 0, blockSize: '2rem' }])
export const savedViewsSaveBtn = style({
  display: 'inline-flex',
  alignItems: 'center',
  blockSize: '2rem',
  paddingInline: '0.75rem',
  border: 'none',
  borderRadius: vars.radius.sm,
  background: vars.color.institutional.blueDeep,
  color: vars.color.surface.default,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
  cursor: 'pointer',
  ':disabled': { opacity: 0.5, cursor: 'not-allowed' },
})
export const savedViewsDivider = style({
  blockSize: vars.borderWidth.thin,
  background: vars.color.institutional.paperRule,
  marginBlock: vars.space.xs,
})
export const savedViewsEmpty = style({
  paddingInline: vars.space.md,
  paddingBlock: vars.space.sm,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink5,
})
// Uma visão salva na lista: nome (aplica ao clicar) + botão excluir.
export const savedViewsItem = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.xs,
  paddingInline: vars.space.sm,
  paddingInlineStart: vars.space.md,
})
export const savedViewsApply = style({
  flex: 1,
  minInlineSize: 0,
  display: 'block',
  paddingBlock: '0.4375rem',
  border: 'none',
  background: 'transparent',
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink2,
  textAlign: 'start',
  cursor: 'pointer',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  borderRadius: vars.radius.sm,
  ':hover': { background: vars.color.institutional.blueBg },
})
export const savedViewsDelete = style([filterChipRemove]) // reusa o × dos chips de filtro

// ── Seletor de colunas (spec 129) — botão "Colunas" + menu de checkboxes, mesma pele das Visões ──
export const columnsWrap = savedViewsWrap
export const columnsBtn = savedViewsBtn
export const columnsMenu = style([
  addFilterMenu,
  { minInlineSize: '15rem', paddingBlock: vars.space.sm, zIndex: 50 },
])
// Backdrop invisível de tela cheia: clicar fora fecha o menu (é um <button>, acessível).
export const columnsBackdrop = style({
  position: 'fixed',
  inset: 0,
  zIndex: 40,
  border: 'none',
  background: 'transparent',
  cursor: 'default',
})
// Uma coluna = checkbox + rótulo (o <label> inteiro é clicável).
export const columnsItem = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.sm,
  paddingBlock: '0.4375rem',
  paddingInline: vars.space.md,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink2,
  cursor: 'pointer',
  userSelect: 'none',
  ':hover': { background: vars.color.institutional.paperWarm },
})
// Coluna fixa (Documento/Status): marcada e travada — e PARECE travada, não só `disabled` no DOM.
export const columnsItemLocked = style([
  columnsItem,
  { color: vars.color.institutional.ink5, cursor: 'not-allowed', ':hover': { background: 'transparent' } },
])
export const columnsCheck = style({
  inlineSize: '1rem',
  blockSize: '1rem',
  accentColor: vars.color.institutional.blueDeep,
  cursor: 'inherit',
  ':disabled': { opacity: 0.5 },
})
export const columnsLockedHint = style({
  marginInlineStart: 'auto',
  fontSize: vars.font.size['2xs'],
  color: vars.color.institutional.ink5,
})
export const columnsShowAll = style([
  savedViewsApply,
  {
    flex: 'none',
    inlineSize: '100%',
    paddingInline: vars.space.md,
    color: vars.color.institutional.blueDeep,
    fontWeight: vars.font.weight.semibold,
    ':disabled': { color: vars.color.institutional.ink5, cursor: 'not-allowed' },
  },
])

// ── Modal de confirmação de EXCLUSÃO (hard-delete) ────────────────────────────
export const confirmOverlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 200,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: vars.space.lg,
  background: vars.color.institutional.overlay,
})
export const confirmDialog = style({
  inlineSize: '28rem',
  maxInlineSize: '100%',
  padding: vars.space.lg,
  background: vars.color.surface.default,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.shadow.card,
})
export const confirmTitle = style({
  margin: 0,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.bold,
  color: vars.color.institutional.ink2,
})
export const confirmText = style({
  marginBlock: vars.space.sm,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.sm,
  lineHeight: 1.5,
  color: vars.color.institutional.ink3,
})
export const confirmWarn = style({
  marginBlockStart: vars.space.sm,
  padding: vars.space.sm,
  borderRadius: vars.radius.sm,
  background: vars.color.feedback.errorBg,
  color: vars.color.feedback.errorText,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
})
export const confirmActions = style({
  display: 'flex',
  justifyContent: 'flex-end',
  gap: vars.space.sm,
  marginBlockStart: vars.space.lg,
})
const confirmBtnBase = {
  blockSize: '2.5rem',
  paddingInline: vars.space.lg,
  borderRadius: vars.radius.md,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.bold,
  cursor: 'pointer',
} as const
export const confirmCancelBtn = style([
  confirmBtnBase,
  {
    border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
    background: vars.color.surface.default,
    color: vars.color.institutional.ink2,
    ':hover': { background: vars.color.institutional.paperWarm },
  },
])
export const confirmDeleteBtn = style([
  confirmBtnBase,
  {
    border: 'none',
    background: vars.color.feedback.errorText,
    color: vars.color.surface.default,
    ':hover': { filter: 'brightness(0.95)' },
    ':disabled': { opacity: 0.6, cursor: 'not-allowed' },
  },
])
// Botão primário (azul da marca) — usado no modal de Alterar vencimento.
export const confirmPrimaryBtn = style([
  confirmBtnBase,
  {
    border: 'none',
    background: vars.color.institutional.blueDeep,
    color: vars.color.surface.default,
    ':hover': { filter: 'brightness(0.95)' },
    ':disabled': { opacity: 0.6, cursor: 'not-allowed' },
  },
])
// Input de data do modal de Alterar vencimento.
export const confirmDateInput = style({
  inlineSize: '100%',
  marginBlockStart: vars.space.sm,
  paddingBlock: vars.space.sm,
  paddingInline: vars.space.md,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  borderRadius: vars.radius.md,
  background: vars.color.surface.default,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.sm,
  color: vars.color.institutional.ink2,
})

// Spec 119 — modal de desfazimento: o motivo (obrigatório) e a lista dos títulos que vão voltar.
export const confirmTextarea = style([
  confirmDateInput,
  {
    minBlockSize: `calc(${vars.space.xl} * 3)`,
    resize: 'vertical',
    lineHeight: 1.5,
  },
])
export const confirmList = style({
  marginBlock: vars.space.sm,
  paddingInlineStart: vars.space.lg,
  maxBlockSize: '12rem',
  overflowY: 'auto',
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.xs,
  lineHeight: 1.6,
  color: vars.color.institutional.ink2,
})

// ── Grid (Figma 205-638) — enriquecido pela 012/#47: + Contrato, Forma, Emissão, Bruto ─────────────
// Larguras balanceadas (espaço proporcional entre as colunas); Fornecedor é a flexível (minmax).
// Ordem: checkbox · Tipo · Documento · Fornecedor · Contrato · Forma · Emissão · Venc · Bruto · Líquido ·
// Status. (Emissão é placeholder "—" até o backend expô-la na lista — core-api#95.)
// tracks: checkbox · type · doc · supplier · contract · forma · emissão · vencimento · pagamento(#231) · bruto · líquido · status
//
// Spec 129 (seletor de colunas): a track de cada coluna mora aqui, por chave do `COLUMNS`; o grid monta o
// `grid-template-columns` só com as visíveis e o publica em `--cap-grid-cols`. `minRem` = largura mínima
// da track — soma para a largura mínima da linha.
// Toda coluna é `minmax(mínimo, peso fr)` com peso = o próprio mínimo: a sobra de largura (tela larga ou
// colunas escondidas) se reparte em PROPORÇÃO entre as visíveis. Antes só o Fornecedor era flexível e
// engolia todo o espaço liberado. Fornecedor leva peso maior (21 = 15 × 1,4, o 1.4fr de antes).
export const CHECKBOX_TRACK = { track: '2.25rem', minRem: 2.25 }
export const COLUMN_TRACKS = {
  type: { track: 'minmax(4.75rem, 4.75fr)', minRem: 4.75 },
  documentNumber: { track: 'minmax(7rem, 7fr)', minRem: 7 },
  supplier: { track: 'minmax(15rem, 21fr)', minRem: 15 },
  contract: { track: 'minmax(6.5rem, 6.5fr)', minRem: 6.5 },
  paymentMethod: { track: 'minmax(8.5rem, 8.5fr)', minRem: 8.5 },
  emissao: { track: 'minmax(6.5rem, 6.5fr)', minRem: 6.5 },
  due: { track: 'minmax(6.5rem, 6.5fr)', minRem: 6.5 },
  pagamento: { track: 'minmax(6.5rem, 6.5fr)', minRem: 6.5 },
  gross: { track: 'minmax(7rem, 7fr)', minRem: 7 },
  net: { track: 'minmax(7rem, 7fr)', minRem: 7 },
  status: { track: 'minmax(7.5rem, 7.5fr)', minRem: 7.5 },
}
// Vão entre colunas (o `gap` do head/row), em rem — entra na conta da largura mínima.
export const GRID_GAP_REM = 1
// Custom properties que o grid publica no scroller; head e row herdam. Sem elas (fallback), todas as
// colunas.
export const GRID_COLS_PROP = '--cap-grid-cols'
export const GRID_ROW_MIN_PROP = '--cap-row-min'

const GRID_COLS = `var(${GRID_COLS_PROP}, 2.25rem minmax(4.75rem, 4.75fr) minmax(7rem, 7fr) minmax(15rem, 21fr) minmax(6.5rem, 6.5fr) minmax(8.5rem, 8.5fr) minmax(6.5rem, 6.5fr) minmax(6.5rem, 6.5fr) minmax(6.5rem, 6.5fr) minmax(7rem, 7fr) minmax(7rem, 7fr) minmax(7.5rem, 7.5fr))`

// Largura mínima de UMA linha (header e rows): soma das tracks (85rem com todas) + os gaps de 1rem (11) +
// o paddingInline da linha. A largura mínima mora na LINHA, não no scroller: com ela no scroller (antes
// 88rem < ~99rem do conteúdo), a linha transbordava o próprio scroller — o fundo do header acabava no meio
// (Bruto) e a rolagem horizontal se dividia entre o grid e a tela.
const ROW_MIN_INLINE = `calc(var(${GRID_ROW_MIN_PROP}, 96rem) + 2 * ${vars.space.lg})`

// Faixa do grid: ocupa TODA a altura que sobra na tela (entre a filter-bar e o rodapé fixo). A altura vem
// do layout, não de uma conta fixa — com `calc(100dvh - 18rem)`, qualquer coisa a mais no topo (linha de
// filtros ativos, chips que rolam, zoom) empurrava o fim do grid para baixo do rodapé: a última linha
// ficava cortada e a barra horizontal, escondida.
export const gridWrap = style({
  // paddingInline = 28px (brand.space.xxl): recuo da marca — alinha a tabela ao título e dá folga p/ a sombra.
  paddingInline: brand.space.xxl,
  paddingBlock: vars.space.md,
  flex: 1,
  minBlockSize: 0, // permite o scroller interno encolher dentro do flex da tela
  display: 'flex',
  flexDirection: 'column',
})
// Scroller do grid (2 eixos), espelhando o grid de Contratos: rola na vertical com header sticky e na
// horizontal quando a linha (ROW_MIN_INLINE) passa da largura disponível. As DUAS barras ficam dentro da
// área visível: o scroller nunca é mais alto que a faixa nem mais largo que a tela. Com poucas linhas, ele
// encolhe para o conteúdo (flex 0 1 auto), sem caixa vazia. Scrollbar fina/discreta da marca.
export const grid = style({
  flex: '0 1 auto',
  minBlockSize: 0,
  overflow: 'auto',
  // Borda clareada + profundidade (kit de grid) — mesmo tratamento do grid de Contratos.
  border: `${vars.borderWidth.thin} solid color-mix(in srgb, ${vars.color.institutional.paperRule} 55%, ${vars.color.institutional.paperWarm})`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
  boxShadow: brand.shadow.cardDepth,
  selectors: {
    '&::-webkit-scrollbar': { width: '0.625rem', height: '0.625rem' },
    '&::-webkit-scrollbar-track': {
      background: vars.color.institutional.paperWarm,
      borderRadius: vars.radius.md,
    },
    '&::-webkit-scrollbar-thumb': {
      background: `color-mix(in srgb, ${vars.color.institutional.ink5} 15%, ${vars.color.institutional.paperRule})`,
      borderRadius: vars.radius.md,
      border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperWarm}`,
    },
    '&::-webkit-scrollbar-thumb:hover': {
      background: `color-mix(in srgb, ${vars.color.institutional.ink5} 30%, ${vars.color.institutional.paperRule})`,
    },
  },
})
export const head = style({
  display: 'grid',
  gridTemplateColumns: GRID_COLS,
  gap: '1rem', // 16px — mais respiro entre colunas (ex.: Líquido ↔ Status)
  alignItems: 'center',
  minInlineSize: ROW_MIN_INLINE, // fundo e régua cobrem todas as colunas ao rolar na horizontal
  minBlockSize: '2.25rem', // 36px
  paddingInline: vars.space.lg,
  background: vars.color.institutional.paperWarm,
  borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  position: 'sticky', // fixa o cabeçalho ao rolar na vertical (padrão do grid de Contratos)
  top: 0,
  zIndex: 5,
})
// Cabeçalho denso (Figma "Badge"): caixa-alta, bold, tracking largo, ink-5. Fonte +1px (sobre o 2xs=9px).
export const headCell = style({
  fontFamily: vars.font.family.heading,
  fontSize: `calc(${vars.font.size['2xs']} + 0.0625rem)`, // +1px sobre o 2xs (9px → 10px)
  fontWeight: vars.font.weight.bold,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: vars.color.institutional.ink5,
})
export const headCellRight = style([headCell, { textAlign: 'right' }])

export const row = style({
  display: 'grid',
  gridTemplateColumns: GRID_COLS,
  gap: '1rem', // 16px — alinhado ao header; mais respiro entre colunas
  alignItems: 'center',
  minInlineSize: ROW_MIN_INLINE, // mesma largura do header (hover e régua até a última coluna)
  minBlockSize: '3.5rem', // 56px
  paddingInline: vars.space.lg,
  borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  fontFamily: vars.font.family.heading, // Inter no corpo da tabela (só a família; padroniza com o grid de Contratos)
  fontSize: `calc(${vars.font.size.xs} + 0.0625rem)`, // +1px sobre o xs (12px → 13px) nos campos
  color: vars.color.institutional.ink2,
  transition: 'background 120ms ease',
  ':hover': { background: vars.color.institutional.paperWarm },
  ':last-child': { borderBlockEnd: 'none' },
})
export const cell = style({ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' })
export const cellMutedDoc = style([
  cell,
  { fontFamily: vars.font.family.mono, color: vars.color.institutional.ink4 },
])
// Coluna Documento (Figma): número (mono) + sublinha "série …" (mono, menor, esmaecida).
export const cellDoc = style({
  display: 'flex',
  flexDirection: 'column',
  gap: '0.0625rem',
  minInlineSize: 0,
  overflow: 'hidden',
})
export const cellDocNumber = style([cellMutedDoc, { color: vars.color.institutional.ink2 }])
export const cellDocSeries = style([
  cell,
  {
    fontFamily: vars.font.family.mono,
    fontSize: vars.font.size['2xs'],
    color: vars.color.institutional.ink5,
  },
])
export const cellNet = style({ textAlign: 'right', fontFamily: vars.font.family.mono })
// Bruto (Figma): mono à direita, tom mais discreto que o Líquido.
export const cellGross = style([cellNet, { color: vars.color.institutional.ink4 }])
// Badge de TIPO (Figma grid / mock) — base de layout (9px bold caixa-alta); a COR vem por variante de tipo.
export const typeBadge = style({
  justifySelf: 'start',
  display: 'inline-flex',
  alignItems: 'center',
  paddingBlock: '0.0625rem',
  paddingInline: vars.space.xs,
  borderRadius: vars.radius.sm,
  border: '0.5px solid transparent', // reservado p/ as variantes com borda (não desloca o baseline)
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
})

// Cores por DocumentType (mock): azul = NFS-e/Fatura · âmbar = RPA · laranja = Boleto · neutro = DANFE/
// Recibo/Imposto. Mapeado em tokens do DS (marca azul; reuso de partnerType p/ âmbar/laranja).
export const typeBadgeVariant = styleVariants({
  'NFS-e': { background: vars.color.institutional.blueBg, color: vars.color.institutional.blueDeep },
  Fatura: {
    background: vars.color.institutional.blueBg,
    color: vars.color.institutional.blueDeep,
    borderColor: vars.color.institutional.blueLine,
  },
  DANFE: { background: vars.color.institutional.paperBeige, color: vars.color.institutional.ink2 },
  RPA: {
    background: vars.color.partnerType.collaborator.background,
    color: vars.color.partnerType.collaborator.text,
  },
  Boleto: {
    background: vars.color.partnerType.act.background,
    color: vars.color.partnerType.act.text,
  },
  Recibo: {
    background: vars.color.institutional.paperWarm,
    color: vars.color.institutional.ink3,
    borderColor: vars.color.institutional.paperRule,
  },
  Imposto: {
    background: vars.color.institutional.paperWarm,
    color: vars.color.institutional.ink3,
    borderColor: vars.color.institutional.paperRule,
  },
  neutral: { background: vars.color.institutional.paperBeige, color: vars.color.institutional.ink3 },
})

// Badge de status — Figma "Badge" 9px bold caixa-alta.
export const statusBadge = style({
  justifySelf: 'start',
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.bold,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  paddingBlock: vars.space.xs,
  paddingInline: vars.space.sm,
  borderRadius: vars.radius.xl,
})
export const statusVariant = styleVariants({
  Rascunho: { background: vars.color.status.cancelledBg, color: vars.color.status.cancelledText },
  Aberto: { background: vars.color.status.pendingBg, color: vars.color.status.pendingText },
  // #201: Aprovado = AZUL CLARO; Transmitido = AZUL (finished); Pago = VERDE (active); Conciliado = ROXO.
  // Aberto = amarelo (pending). Todas distintas; os dois azuis diferem na tonalidade (claro × forte).
  Aprovado: { background: vars.color.status.approvedBg, color: vars.color.status.approvedText },
  Transmitido: { background: vars.color.status.finishedBg, color: vars.color.status.finishedText },
  Recusado: { background: vars.color.status.terminatedBg, color: vars.color.status.terminatedText },
  Pago: { background: vars.color.status.activeBg, color: vars.color.status.activeText },
  Conciliado: { background: vars.color.status.reconciledBg, color: vars.color.status.reconciledText },
})

export const placeholder = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space.xs,
  paddingBlock: vars.space.xl,
  paddingInline: vars.space.lg,
  color: vars.color.text.muted,
  fontFamily: vars.font.family.body, // Nunito (marca) — a frase do vazio/loading herdava a serifa do body
  fontSize: vars.font.size.sm,
  textAlign: 'center',
})
export const placeholderTitle = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.md,
  color: vars.color.text.secondary,
})
export const errorBanner = style({
  fontFamily: vars.font.family.body,
  paddingBlock: vars.space.md,
  paddingInline: vars.space.lg,
  background: vars.color.feedback.errorBg,
  color: vars.color.feedback.errorText,
  fontSize: vars.font.size.sm,
  textAlign: 'center',
})

// ── Bottombar (footer no padrão Contratos): paginação + Novo Documento ────────
export const bottombar = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.sm,
  height: '3.5rem',
  paddingInline: vars.space.lg,
  // Fonte da marca (Nunito) nos itens do footer; valores monetários (mono) sobrescrevem pontualmente.
  fontFamily: vars.font.family.body,
  background: vars.color.institutional.paperWarm,
  borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  position: 'fixed',
  insetBlockEnd: 0,
  insetInlineStart: 'var(--sidebar-width, 14rem)',
  insetInlineEnd: 0,
  zIndex: 100,
})
// Grupo à direita do footer: Exportar + Novo Documento.
export const footerActions = style({
  marginInlineStart: 'auto',
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.sm,
  flexShrink: 0,
})
export const newButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.sm,
  flexShrink: 0,
  whiteSpace: 'nowrap',
  textDecoration: 'none',
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.medium,
  fontFamily: vars.font.family.body,
  color: vars.color.surface.default,
  background: vars.color.institutional.blue,
  paddingBlock: vars.space.sm,
  paddingInline: vars.space.md,
  borderRadius: vars.radius.md,
  ':hover': { background: vars.color.institutional.blueDeep },
})

export const pagination = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.md,
  fontSize: vars.font.size.sm,
  color: vars.color.text.muted,
})
export const pageRange = style({})
export const pageNav = style({ display: 'flex', gap: vars.space.xs })
export const pageBtn = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  inlineSize: '2rem',
  blockSize: '2rem',
  border: `${vars.borderWidth.thin} solid ${vars.color.border.default}`,
  borderRadius: vars.radius.md,
  background: vars.color.surface.default,
  color: vars.color.text.secondary,
  cursor: 'pointer',
  ':disabled': { opacity: 0.4, cursor: 'not-allowed' },
})
export const separator = style({ color: vars.color.institutional.ink5 })
export const select = style({
  border: `${vars.borderWidth.thin} solid ${vars.color.border.default}`,
  borderRadius: vars.radius.sm,
  background: vars.color.surface.default,
  color: vars.color.text.secondary,
  fontFamily: vars.font.family.body, // <select> não herda font-family por padrão
  fontSize: vars.font.size.sm,
  paddingBlock: vars.space.xs,
  paddingInline: vars.space.xs,
  cursor: 'pointer',
})
export const perPageLabel = style({ color: vars.color.text.muted })

// ── Linha clicável (abre detalhe/drawer) — só afeta cursor/hover; NÃO reseta a tipografia da linha ──
export const rowClickable = style({
  cursor: 'pointer',
  ':hover': { background: vars.color.institutional.blueBg },
})

// Célula da checkbox (1ª coluna) — centraliza e não dispara o clique da linha (stopPropagation no JSX).
export const cellCheckbox = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  // Estica na altura da linha e avança sobre a folga da coluna seguinte: a mira de marcar precisa de
  // margem, senão errar por poucos pixels abre o drawer no meio de uma seleção em massa.
  alignSelf: 'stretch',
  paddingInlineEnd: vars.space.sm,
})
// Linha selecionada — realce sutil (mock: bg azul claro), prevalece sobre o hover.
export const rowSelected = style({
  background: vars.color.institutional.blueBg,
  ':hover': { background: vars.color.institutional.blueBg },
})

/**
 * Linha cujo título está ABERTO no drawer. Mantém o realce de hover e acrescenta uma barra à
 * esquerda — com o backdrop escuro por cima da grade, o azul sozinho ficaria lavado, e a barra
 * sobrevive porque é forma, não só cor.
 *
 * Distinta de `rowSelected` de propósito: marcada (vai na remessa) e aberta (estou lendo) são
 * estados diferentes, e podem coexistir na mesma linha.
 */
export const rowActive = style([
  rowSelected,
  {
    position: 'relative',
    boxShadow: `inset 0.1875rem 0 0 0 ${vars.color.institutional.blueDeep}`,
  },
])

// ── Barra de seleção (mock: substitui a paginação quando há linhas marcadas) ───
export const selBar = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.sm,
  minInlineSize: 0,
})
export const selCount = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.xs,
  paddingBlock: vars.space.xs,
  paddingInline: vars.space.sm,
  borderRadius: vars.radius.xl,
  background: vars.color.institutional.blueBg,
  color: vars.color.institutional.blueDeep,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
})
export const selSum = style({
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.ink2,
  whiteSpace: 'nowrap',
})
export const selSumLabel = style({
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink4,
  whiteSpace: 'nowrap',
})
export const selClear = style({
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
  color: vars.color.institutional.blue,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
  textDecoration: 'underline',
  textUnderlineOffset: '0.125rem',
})
// Erro de ação em massa (ex.: 409 de versão) — texto discreto na barra de seleção.
// `flex` em coluna porque o bloco deixou de ser uma frase só: abaixo do cabeçalho vem UMA LINHA POR
// DOCUMENTO que falhou, com o motivo que o core-api devolveu.
export const selError = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.xs,
  fontSize: vars.font.size.xs,
  color: vars.color.status.terminatedText,
})

// A linha do documento que falhou. Recuada para se ler como detalhe do cabeçalho acima, e não como
// um segundo erro solto — numa seleção grande são várias, e sem o recuo viram um bloco indistinto.
export const selErrorLine = style({
  display: 'block',
  paddingInlineStart: vars.space.sm,
})

// ── Drawer de Detalhe do Documento (onda 2) ───────────────────────────────────
// Painel lateral com backdrop ESCURECIDO (decisão da P.O., 21/08 — reverte o "sem escurecer" do
// mock). O drawer carrega o detalhe de UM título; sem o escurecimento a grade atrás competia com ele
// e não ficava claro que a tela tinha um foco. O backdrop segue fechando ao clicar fora, e a linha de
// origem fica realçada (`rowActive`) para não se perder de vista qual título está aberto.
export const drawerOverlay = style({
  position: 'fixed',
  // Começa ABAIXO do topbar do sistema p/ o header do drawer ficar visível (não some atrás do topbar).
  insetBlockStart: vars.size.topbar,
  insetBlockEnd: 0,
  insetInlineStart: 0,
  insetInlineEnd: 0,
  zIndex: 300,
  background: vars.color.institutional.overlay,
  display: 'flex',
  justifyContent: 'flex-end',
})
export const drawerPanel = style({
  inlineSize: 'min(27rem, 100%)',
  blockSize: '100%',
  display: 'flex',
  flexDirection: 'column',
  background: vars.color.surface.default,
  boxShadow: vars.shadow.cardElevated,
  // Base na fonte da marca (Nunito); overlines/badges (Inter) e números (mono) sobrescrevem pontualmente.
  fontFamily: vars.font.family.body,
})
export const drawerHeader = style({
  flexShrink: 0,
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space.md,
  paddingBlock: vars.space.md,
  paddingInline: vars.space.lg,
  borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
})
export const drawerOverline = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: vars.color.institutional.ink5,
})
export const drawerTitle = style({
  margin: 0,
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size.md,
  fontWeight: vars.font.weight.bold,
  color: vars.color.institutional.ink2,
})
export const drawerClose = style({
  marginInlineStart: 'auto',
  flexShrink: 0,
  inlineSize: '1.75rem',
  blockSize: '1.75rem',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: vars.radius.md,
  border: 'none',
  background: 'transparent',
  color: vars.color.institutional.ink4,
  cursor: 'pointer',
  ':hover': { background: vars.color.institutional.paperWarm },
})
export const drawerBody = style({
  flex: 1,
  minBlockSize: 0,
  overflowY: 'auto',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.lg,
  padding: vars.space.lg,
})

// ── Abas do drawer (Detalhes | Histórico) ───────────────────────────────────────
export const dwTabs = style({
  display: 'flex',
  gap: vars.space.lg,
  paddingInline: vars.space.lg,
  borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
})
const dwTabBase = {
  appearance: 'none',
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
  paddingBlock: vars.space.sm,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.sm,
  marginBlockEnd: `-${vars.borderWidth.thin}`,
} as const
export const dwTab = styleVariants({
  active: {
    ...dwTabBase,
    color: vars.color.institutional.ink2,
    fontWeight: vars.font.weight.semibold,
    borderBlockEnd: `${vars.borderWidth.thick} solid ${vars.color.institutional.blueDeep}`,
  },
  inactive: { ...dwTabBase, color: vars.color.institutional.ink5 },
})

// ── Timeline (Histórico) ─────────────────────────────────────────────────────────
export const timelineWrap = style({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.lg,
})
// Régua contínua no CENTRO dos dots (dot Ø 0.75rem → centro em 0.375rem a partir da borda esquerda do item).
export const timelineLine = style({
  position: 'absolute',
  insetBlockStart: '0.4rem',
  insetBlockEnd: '0.4rem',
  insetInlineStart: '0.375rem',
  inlineSize: vars.borderWidth.thick,
  background: vars.color.institutional.paperRule,
})
// O conteúdo recua 1.5rem (a calha do dot); o dot fica em insetInlineStart:0 → NUNCA sobre o texto.
export const timelineItem = style({ position: 'relative', paddingInlineStart: '1.5rem' })
const timelineDotBase = {
  position: 'absolute',
  insetInlineStart: 0,
  insetBlockStart: '0.3rem',
  inlineSize: '0.75rem',
  blockSize: '0.75rem',
  borderRadius: '50%',
  boxShadow: `0 0 0 0.1875rem ${vars.color.surface.default}`, // "corta" a régua atrás do dot
} as const
// Cor do nó = cor do STATUS que o evento representa (paridade com os pills do grid).
export const timelineDot = styleVariants({
  paid: { ...timelineDotBase, background: vars.color.status.activeText }, // verde
  approved: { ...timelineDotBase, background: vars.color.status.approvedText }, // azul
  transmitted: { ...timelineDotBase, background: vars.color.status.finishedText }, // azul escuro
  reconciled: { ...timelineDotBase, background: vars.color.status.reconciledText }, // roxo
  open: { ...timelineDotBase, background: vars.color.status.pendingText }, // âmbar
  draft: { ...timelineDotBase, background: vars.color.status.cancelledText }, // cinza
})
export const timelineHead = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: vars.space.sm,
  alignItems: 'baseline',
})
export const timelineLabelGroup = style({
  display: 'inline-flex',
  alignItems: 'baseline',
  flexWrap: 'wrap',
  gap: vars.space.xs,
  minInlineSize: 0,
})
export const timelineLabel = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.ink2,
})
// Tag do ALVO (Documento / Título principal / Imposto X) — distingue o que ocorreu com cada título.
export const timelineTargetTag = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.blueDeep,
  background: vars.color.institutional.blueBg,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.blueLine}`,
  borderRadius: vars.radius.sm,
  paddingBlock: '0.0625rem',
  paddingInline: vars.space.xs,
  whiteSpace: 'nowrap',
})
export const timelineDate = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink5,
  whiteSpace: 'nowrap',
})
export const timelineActor = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink5,
  marginBlockStart: '0.125rem',
})
export const timelineChanges = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space.xs,
  marginBlockStart: vars.space.xs,
})
export const timelineChangePill = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.xs,
  background: vars.color.surface.default,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  borderRadius: vars.radius.sm,
  paddingBlock: '0.125rem',
  paddingInline: vars.space.sm,
  color: vars.color.institutional.ink5,
})
export const timelineStateBox = style({
  padding: vars.space.xl,
  textAlign: 'center',
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.sm,
  color: vars.color.institutional.ink5,
})
export const drawerSectionTitle = style({
  margin: `0 0 ${vars.space.sm}`,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: vars.color.institutional.ink5,
})
export const detailGrid = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: vars.space.sm,
})
export const detailField = style({
  display: 'flex',
  flexDirection: 'column',
  gap: '0.125rem',
  minInlineSize: 0,
})
export const detailLabel = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.semibold,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: vars.color.institutional.ink5,
})
export const detailValue = style({
  fontFamily: vars.font.family.body, // valor = Nunito (marca)
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink2,
})
export const compRow = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: vars.space.sm,
  paddingBlock: vars.space.xs,
  fontSize: vars.font.size.xs,
  color: vars.color.text.secondary,
})
export const compVal = style({ fontFamily: vars.font.family.mono, color: vars.color.institutional.ink2 })
// Linha única de Retenções (soma) destacada em vermelho (mock): "− Retenções (IRRF, INSS, ISS)  (R$ 550,00)".
export const compRowRetentions = style([
  compRow,
  {
    marginBlock: vars.space.xs,
    paddingInline: vars.space.sm,
    borderRadius: vars.radius.sm,
    background: vars.color.feedback.errorBg,
    color: vars.color.feedback.errorText,
    fontWeight: vars.font.weight.semibold,
  },
])
export const compValRetentions = style([
  compVal,
  { color: vars.color.feedback.errorText, fontWeight: vars.font.weight.semibold },
])
export const netRow = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  marginBlockStart: vars.space.xs,
  paddingBlockStart: vars.space.sm,
  borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
})
export const netLabel = style({
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: vars.color.institutional.blueDeep,
})
export const netVal = style({
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.blueDeep,
})
export const tituloCard = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.sm,
  paddingBlock: vars.space.sm,
  paddingInline: vars.space.md,
  marginBlockEnd: vars.space.xs,
  borderRadius: vars.radius.md,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
})
export const tituloKind = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minInlineSize: '2.75rem',
  paddingBlock: '0.0625rem',
  paddingInline: vars.space.xs,
  borderRadius: vars.radius.sm,
  background: vars.color.institutional.blueBg,
  color: vars.color.institutional.blueDeep,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.bold,
  textTransform: 'uppercase',
})
export const tituloInfo = style({
  flex: 1,
  minInlineSize: 0,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink3,
})
export const tituloVal = style({
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size.xs,
  color: vars.color.institutional.ink2,
})
export const drawerFooter = style({
  flexShrink: 0,
  display: 'flex',
  justifyContent: 'space-between', // Figma: Editar (esq.) · Fechar (dir.)
  alignItems: 'center',
  gap: vars.space.sm,
  blockSize: '3.5rem', // mesma altura do footer da página (alinhado)
  paddingInline: vars.space.lg, // mesmo recuo lateral do footer da página
  // Levemente diferenciado do footer da página (paperWarm) — um tom acima (paperBeige).
  background: vars.color.institutional.paperBeige,
  borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
})
export const drawerCloseBtn = style({
  blockSize: '2.5rem',
  paddingInline: vars.space.lg,
  borderRadius: vars.radius.md,
  border: 'none',
  background: vars.color.institutional.blue,
  color: vars.color.surface.default,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.bold,
  cursor: 'pointer',
  ':hover': { background: vars.color.institutional.blueDeep },
})
// Botão secundário do footer (Editar pagamento) — padrão da tela de criar contrato.
export const drawerEditBtn = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.sm,
  blockSize: '2.5rem',
  paddingInline: vars.space.lg,
  borderRadius: vars.radius.md,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  background: vars.color.surface.default,
  color: vars.color.institutional.ink2,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.bold,
  cursor: 'pointer',
  ':hover': { background: vars.color.institutional.blueBg, borderColor: vars.color.institutional.blueLine },
})
export const dwSection = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.sm,
  inlineSize: '100%',
})
// Cabeçalho de seção do drawer (Figma): rótulo + contador + régua fina preenchendo a linha.
export const dwSectionLabel = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.sm,
  inlineSize: '100%',
})
export const dwSectionRule = style({
  flex: 1,
  blockSize: vars.borderWidth.thin,
  background: vars.color.institutional.paperRule,
})
export const dwSectionCount = style({
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size['2xs'],
  color: vars.color.institutional.ink4,
})
// Card de Título Gerado (pai/filho) — Figma dw-titulo-card (sem "parcela": usamos pai + retenções).
export const tituloLeft = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.xs,
  flex: 1,
  minInlineSize: 0,
})
export const tituloOverline = style({
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: vars.color.institutional.ink5,
})
export const tituloNome = style({
  fontFamily: vars.font.family.body, // nome do título = Nunito (marca)
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.ink2,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
})
export const tituloVenc = style({
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size['2xs'],
  color: vars.color.institutional.ink5,
})
export const tituloRight = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: vars.space.xs,
  flexShrink: 0,
})
export const tituloValBold = style({
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.bold,
  color: vars.color.institutional.ink2,
  whiteSpace: 'nowrap',
})
export const statusPill = style({
  display: 'inline-flex',
  alignItems: 'center',
  paddingBlock: '0.1875rem',
  paddingInline: '0.625rem',
  borderRadius: '1.5rem',
  background: vars.color.institutional.paperBeige,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.ink4,
  whiteSpace: 'nowrap',
})

// Pílula de status do drawer (Figma): dot + rótulo, COR via `statusVariant`. Shape sem cor própria
// (a cor vem da variante); o dot herda a cor do texto (currentColor).
export const dwStatusPill = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space.xs,
  paddingBlock: '0.1875rem',
  paddingInline: '0.625rem',
  borderRadius: vars.radius.xl,
  fontFamily: vars.font.family.heading,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.semibold,
  textTransform: 'uppercase', // CAIXA ALTA igual aos status do grid (pedido P.O.)
  letterSpacing: '0.04em',
  whiteSpace: 'nowrap',
  '::before': {
    content: '""',
    inlineSize: '0.3125rem',
    blockSize: '0.3125rem',
    borderRadius: '50%',
    background: 'currentColor',
  },
})

// Valor de campo em fonte MONO (Número, Vencimento) — Figma "Mono/Value".
export const detailValueMono = style([detailValue, { fontFamily: vars.font.family.mono }])

// Card de Forma de Pagamento (Figma dw-pix-card) — só o método (chave/banco/favorecido dependem de
// enriquecer o detalhe). Borda fina + cantos arredondados.
export const paymentCard = style({
  inlineSize: '100%',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.sm,
  paddingBlock: vars.space.md,
  paddingInline: vars.space.md,
  borderRadius: vars.radius.lg,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  background: vars.color.surface.default,
})
export const paymentMethodName = style({
  fontFamily: vars.font.family.body, // método = Nunito (marca)
  fontSize: vars.font.size.sm,
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.ink2,
})

// Card do arquivo (Figma FileCard) — placeholder/empty-state honesto: o upload do PDF depende do backend
// (core-api#95). Ícone PDF esmaecido + texto "sem arquivo"; sem botão VER até existir o arquivo.
export const dwFileCard = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space.md,
  inlineSize: '100%',
  padding: vars.space.md,
  borderRadius: vars.radius.lg,
  border: `${vars.borderWidth.thin} solid ${vars.color.institutional.paperRule}`,
  background: vars.color.institutional.paperWarm,
})
export const dwFileIcon = style({
  flexShrink: 0,
  inlineSize: '2.25rem',
  blockSize: '2.25rem',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: vars.radius.md,
  background: vars.color.institutional.paperBeige,
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size['2xs'],
  fontWeight: vars.font.weight.bold,
  letterSpacing: '0.06em',
  color: vars.color.institutional.ink5,
})
export const dwFileInfo = style({
  display: 'flex',
  flexDirection: 'column',
  gap: '0.0625rem',
  minInlineSize: 0,
})
export const dwFileName = style({
  fontFamily: vars.font.family.body, // nome do arquivo = Nunito (marca)
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.semibold,
  color: vars.color.institutional.ink4,
})
export const dwFileMeta = style({
  fontFamily: vars.font.family.mono,
  fontSize: vars.font.size['2xs'],
  color: vars.color.institutional.ink5,
})
// #568: quando HÁ comprovante anexado, o card ganha tinta azul (sinaliza "tem arquivo"); sem anexo
// permanece bege (paperWarm), o estado neutro. Overrides aditivos, compostos por className na view.
export const dwFileCardAttached = style({
  background: vars.color.institutional.blueBg,
  borderColor: vars.color.institutional.blueLine,
})
export const dwFileIconAttached = style({
  background: vars.color.institutional.blue,
  color: vars.color.brand.onBrand,
})
export const dwFileNameAttached = style({
  color: vars.color.institutional.blueDeep,
})
export const dwFileMetaAttached = style({
  color: vars.color.institutional.blue,
})
// ── Impressão (PDF via window.print): esconde o cromo, imprime só o grid ──
globalStyle(`${filterBar}, ${bottombar}`, { '@media': { print: { display: 'none !important' } } })
globalStyle(screen, { '@media': { print: { paddingBlockEnd: '0 !important' } } })
