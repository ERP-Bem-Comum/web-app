import type { Rule } from 'eslint'

const TOOL_DIRECTIVE = /^\s*(?:eslint-|@ts-expect-error\b)/

/** Regra de lint que aceita só TSDoc e as diretivas do ESLint e do TypeScript como comentário. */
export const tsdocOnly: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      proseComment: 'Comentário em prosa é proibido: dê um nome que explique o código ou use TSDoc.',
    },
  },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        const isTsdoc = comment.type === 'Block' && comment.value.startsWith('*')
        if (isTsdoc || TOOL_DIRECTIVE.test(comment.value) || !comment.loc) continue
        context.report({ loc: comment.loc, messageId: 'proseComment' })
      }
    },
  }),
}
