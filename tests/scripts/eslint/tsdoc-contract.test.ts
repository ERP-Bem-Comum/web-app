import { describe, it } from 'node:test'

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import { tsdocContract } from '../../../scripts/eslint/tsdoc-contract.ts'

RuleTester.describe = describe
RuleTester.it = it

type Refusal = 'detached' | 'longSummary' | 'reference' | 'arrow'

const refused = (name: string, code: string, ...reasons: readonly Refusal[]): RuleTester.InvalidTestCase => ({
  name,
  code,
  errors: reasons.map((messageId) => ({ messageId })),
})

const accepted = (name: string, code: string): RuleTester.ValidTestCase => ({ name, code })

new RuleTester({ languageOptions: { parser: tseslint.parser } }).run('tsdoc-contract', tsdocContract, {
  valid: [
    accepted('função exportada', '/** Soma dois números. */\nexport const add = (a, b) => a + b'),
    accepted('função sem export', '/** Soma dois números. */\nfunction add(a, b) { return a + b }'),
    accepted('campo de um tipo', 'type A = Readonly<{\n  /** Chave de acesso. */\n  key: string\n}>'),
    accepted('campo de uma interface', 'interface A {\n  /** Chave de acesso. */\n  key: string\n}'),
    accepted('campo de um objeto', 'const a = {\n  /** Chave de acesso. */\n  key: 1,\n}'),
    accepted('membro de uma classe', 'class A {\n  /** Chave de acesso. */\n  key = 1\n}'),
    accepted(
      'detalhe nas tags',
      '/**\n * Soma dois números.\n * @param a - Primeiro. Aceita negativo.\n * @returns A soma. Nunca `null`.\n */\nexport const add = (a) => a',
    ),
    accepted(
      'resumo quebrado em linhas',
      '/**\n * Soma dois números\n * e devolve o total.\n */\nconst a = 1',
    ),
    accepted('método devolvido por uma fábrica', 'const f = () => ({\n  /** Soma. */\n  add: () => 1,\n})'),
    accepted('variável de um namespace', 'declare namespace N {\n  /** Soma. */\n  const a: number\n}'),
    accepted('palavra spec sem número', '/** Lê a spec do contrato. */\nconst a = 1'),
    accepted('abreviação', '/** Forma de pagamento, p. ex. boleto. */\nconst a = 1'),
    accepted('seta dentro de código', '/** Aplica `(a) => b` à lista. */\nconst a = 1'),
    accepted(
      'seta dentro de exemplo',
      '/**\n * Aplica à lista.\n * @example\n * ```ts\n * map((a) => a)\n * ```\n */\nconst a = 1',
    ),
    accepted(
      'documentação do arquivo',
      '/**\n * Formulário de documento.\n * @packageDocumentation\n */\nimport a from "a"',
    ),
    accepted('comentário que não é TSDoc', '// eslint-disable-next-line no-console\nconst a = 1'),
  ],
  invalid: [
    refused('em cima de um import', '/** Formulário. */\nimport a from "a"', 'detached'),
    refused('em cima de um comando', 'const f = () => {\n  /** Soma. */\n  return 1\n}', 'detached'),
    refused('em cima de um case', 'switch (a) {\n  /** Soma. */\n  case 1:\n}', 'detached'),
    refused('em cima de uma chamada', '/** Soma. */\nrun()', 'detached'),
    refused(
      'em cima de uma variável local',
      'const f = () => {\n  /** Soma. */\n  const a = 1\n  return a\n}',
      'detached',
    ),
    refused(
      'em cima de uma função local',
      'const f = () => {\n  /** Soma. */\n  function g() {}\n  return g\n}',
      'detached',
    ),
    refused('em cima de outro TSDoc', '/** Um. */\n/** Dois. */\nconst a = 1', 'detached'),
    refused('no fim do arquivo', 'const a = 1\n/** Soma. */', 'detached'),
    refused('duas frases', '/** Soma dois números. Aceita negativo. */\nconst a = 1', 'longSummary'),
    refused('segunda frase abre com código', '/** Soma tudo. `a` é o total. */\nconst a = 1', 'longSummary'),
    refused(
      'dois parágrafos',
      '/**\n * Soma dois números\n *\n * e devolve o total\n */\nconst a = 1',
      'longSummary',
    ),
    refused('lista no resumo', '/**\n * Soma:\n * - um\n * - dois\n */\nconst a = 1', 'longSummary'),
    refused('número de issue', '/** Cascata de centros (#341). */\nconst a = 1', 'reference'),
    refused(
      'issue de outro repositório',
      '/** Título saiu na remessa, core-api#823. */\nconst a = 1',
      'reference',
    ),
    refused('tarefa do Linear', '/** Exporta em CSV (CAS-40). */\nconst a = 1', 'reference'),
    refused('número de spec', '/** Travas próprias, spec 125. */\nconst a = 1', 'reference'),
    refused('número de spec com maiúscula', '/** Spec 119: motivo do marco. */\nconst a = 1', 'reference'),
    refused('ADR', '/** Leitor local, ADR-0021. */\nconst a = 1', 'reference'),
    refused('parágrafo da constituição', '/** Estado de tela (§XI). */\nconst a = 1', 'reference'),
    refused('referência escondida em código', '/** Estado de tela `§XI`. */\nconst a = 1', 'reference'),
    refused('referência numa tag', '/**\n * Soma.\n * @remarks Ver #341.\n */\nconst a = 1', 'reference'),
    refused('seta', '/** Boleto/Fatura→Boleto. */\nconst a = 1', 'arrow'),
    refused('seta em ASCII', '/** Boleto -> Guia. */\nconst a = 1', 'arrow'),
    refused(
      'vários motivos de uma vez',
      '/** Troca o centro → zera a categoria (#341). Só na troca. */\nconst a = 1',
      'longSummary',
      'reference',
      'arrow',
    ),
  ],
})
