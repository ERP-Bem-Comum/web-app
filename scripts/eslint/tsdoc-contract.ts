import type { AST, Rule, SourceCode } from 'eslint'

type Refusal = 'detached' | 'longSummary' | 'reference' | 'arrow'

type SourceComment = ReturnType<SourceCode['getAllComments']>[number]

type SyntaxNode = Readonly<{ type: string; range?: AST.Range; parent?: SyntaxNode | null }>

const MODULE_DECLARATIONS: ReadonlySet<string> = new Set([
  'ClassDeclaration',
  'ExportAllDeclaration',
  'ExportDefaultDeclaration',
  'ExportNamedDeclaration',
  'FunctionDeclaration',
  'TSDeclareFunction',
  'TSInterfaceDeclaration',
  'TSModuleDeclaration',
  'TSTypeAliasDeclaration',
  'VariableDeclaration',
])

const MODULE_SCOPES: ReadonlySet<string> = new Set([
  'ExportDefaultDeclaration',
  'ExportNamedDeclaration',
  'Program',
  'TSModuleBlock',
])

const MEMBERS: ReadonlySet<string> = new Set([
  'MethodDefinition',
  'Property',
  'PropertyDefinition',
  'TSAbstractMethodDefinition',
  'TSAbstractPropertyDefinition',
  'TSMethodSignature',
  'TSPropertySignature',
])

const FILE_DOCUMENTATION = /^@packageDocumentation\b/m
const BLOCK_TAG = /^@\w+/m
const CODE = /```[\s\S]*?```|`[^`\n]*`/g
const NEXT_SENTENCE = /[.!?]\s+["'(]*\p{Lu}/u
const NEXT_PARAGRAPH = /\n\s*\n/
const LIST_ITEM = /^(?:[-*•]|\d+[.)])\s/m
const REFERENCE = /(?<!&)#\d{1,5}\b|\bADR-\d+|\bCAS-\d+|\bspecs?[ /]\d+|§/i
const ARROW = /[←-⇿⟵-⟿]|[-=]>|<-/

const textOf = (comment: string): string =>
  comment
    .slice(1)
    .split('\n')
    .map((line) => line.replace(/^\s*\*?\s?/, '').trimEnd())
    .join('\n')
    .trim()

const withoutCode = (text: string): string => text.replace(CODE, 'Código')

const summaryOf = (text: string): string => (text.split(BLOCK_TAG)[0] ?? '').trim()

const hasMoreThanOneSentence = (summary: string): boolean =>
  [NEXT_SENTENCE, NEXT_PARAGRAPH, LIST_ITEM].some((pattern) => pattern.test(summary))

const isDocumentable = ({ type, parent }: SyntaxNode): boolean =>
  MEMBERS.has(type) || (MODULE_DECLARATIONS.has(type) && MODULE_SCOPES.has(parent?.type ?? ''))

const documentsDeclaration = (source: SourceCode, comment: SourceComment): boolean => {
  const next = source.getTokenAfter(comment, { includeComments: true })
  if (!next?.range) return false
  const [start] = next.range
  let node = source.getNodeByRangeIndex(start) as SyntaxNode | null | undefined
  while (node?.range?.[0] === start) {
    if (isDocumentable(node)) return true
    node = node.parent
  }
  return false
}

const refusalsOf = (source: SourceCode, comment: SourceComment): readonly Refusal[] => {
  const text = textOf(comment.value)
  const prose = withoutCode(text)
  const checks: readonly (readonly [Refusal, boolean])[] = [
    ['detached', !FILE_DOCUMENTATION.test(text) && !documentsDeclaration(source, comment)],
    ['longSummary', hasMoreThanOneSentence(summaryOf(prose))],
    ['reference', REFERENCE.test(text)],
    ['arrow', ARROW.test(prose)],
  ]
  return checks.filter(([, refused]) => refused).map(([refusal]) => refusal)
}

/** Regra de lint que aceita TSDoc só como contrato de uma declaração. */
export const tsdocContract: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      detached: 'TSDoc solto: documente uma declaração ou dê um nome que explique o código.',
      longSummary: 'Resumo de TSDoc tem uma frase só: leve o resto para as tags, para nomes ou para testes.',
      reference: 'TSDoc não cita issue, tarefa, spec, ADR nem §: isso fica no git.',
      arrow: 'TSDoc não narra com setas: descreva o contrato em uma frase.',
    },
  },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        const isTsdoc = comment.type === 'Block' && comment.value.startsWith('*')
        if (!isTsdoc || !comment.loc) continue
        for (const messageId of refusalsOf(context.sourceCode, comment)) {
          context.report({ loc: comment.loc, messageId })
        }
      }
    },
  }),
}
