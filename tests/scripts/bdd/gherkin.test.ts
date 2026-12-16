import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import { parseFeature } from '../../../scripts/bdd/gherkin.ts'

const source = (...lines: readonly string[]): string => lines.join('\n')

describe('parseFeature', () => {
  it('lê o título, o identificador e os passos de um cenário', () => {
    const feature = parseFeature(
      source(
        '# language: pt',
        'Funcionalidade: Chave Pix',
        '  Como responsável',
        '',
        '  @CT-001',
        '  Cenário: Celular',
        '    Dado um parceiro',
        '    Quando salvo',
        '    Então a chave é registrada',
      ),
    )

    assert.deepEqual(feature, {
      ok: true,
      value: {
        title: 'Chave Pix',
        scenarios: [
          {
            id: '@CT-001',
            title: 'Celular',
            pending: false,
            steps: [
              { kind: 'given', text: 'um parceiro' },
              { kind: 'when', text: 'salvo' },
              { kind: 'then', text: 'a chave é registrada' },
            ],
          },
        ],
      },
    })
  })

  it('dá ao passo "E" o tipo do passo anterior', () => {
    const feature = parseFeature(
      source(
        'Funcionalidade: F',
        '@CT-001',
        'Cenário: C',
        'Quando informo',
        'E salvo',
        'Então vejo',
        'Mas sem ação',
      ),
    )

    assert.ok(feature.ok)
    assert.deepEqual(
      feature.value.scenarios[0]?.steps.map((step) => step.kind),
      ['when', 'when', 'then', 'then'],
    )
  })

  it('põe os passos do contexto no começo de cada cenário', () => {
    const feature = parseFeature(
      source(
        'Funcionalidade: F',
        'Contexto:',
        'Dado que estou no cadastro',
        '@CT-001',
        'Cenário: A',
        'Quando salvo',
        '@CT-002',
        'Cenário: B',
        'E cancelo',
      ),
    )

    assert.ok(feature.ok)
    assert.deepEqual(
      feature.value.scenarios.map((scenario) => scenario.steps),
      [
        [
          { kind: 'given', text: 'que estou no cadastro' },
          { kind: 'when', text: 'salvo' },
        ],
        [
          { kind: 'given', text: 'que estou no cadastro' },
          { kind: 'given', text: 'cancelo' },
        ],
      ],
    )
  })

  it('lê o esquema do cenário e ignora a tabela de exemplos', () => {
    const feature = parseFeature(
      source(
        'Funcionalidade: F',
        '@CT-001',
        'Esquema do Cenário: Motivo',
        'Quando informo "<chave>"',
        'Exemplos:',
        '| chave |',
        '| 1234 |',
      ),
    )

    assert.ok(feature.ok)
    assert.deepEqual(feature.value.scenarios[0]?.steps, [{ kind: 'when', text: 'informo "<chave>"' }])
  })

  it('marca o cenário com @pendente', () => {
    const feature = parseFeature(source('Funcionalidade: F', '@CT-001 @pendente', 'Cenário: C', 'Dado x'))

    assert.ok(feature.ok)
    assert.equal(feature.value.scenarios[0]?.pending, true)
  })

  const refusals: readonly Readonly<{ name: string; text: string; code: string; line: number }>[] = [
    { name: 'arquivo sem funcionalidade', text: '', code: 'feature-title-missing', line: 1 },
    {
      name: 'cenário sem identificador',
      text: source('Funcionalidade: F', 'Cenário: C'),
      code: 'scenario-id-missing',
      line: 2,
    },
    {
      name: 'identificador repetido',
      text: source('Funcionalidade: F', '@CT-001', 'Cenário: A', 'Dado x', '@CT-001', 'Cenário: B'),
      code: 'scenario-id-duplicated',
      line: 6,
    },
    {
      name: 'passo fora de cenário',
      text: source('Funcionalidade: F', 'Dado x'),
      code: 'step-outside-scenario',
      line: 2,
    },
    {
      name: '"E" sem passo anterior',
      text: source('Funcionalidade: F', '@CT-001', 'Cenário: C', 'E x'),
      code: 'step-without-predecessor',
      line: 4,
    },
    {
      name: 'linha desconhecida dentro do cenário',
      text: source('Funcionalidade: F', '@CT-001', 'Cenário: C', 'Dado x', 'Entao y'),
      code: 'line-not-recognized',
      line: 5,
    },
    {
      name: 'linha que não é tabela nos exemplos',
      text: source('Funcionalidade: F', '@CT-001', 'Cenário: C', 'Dado x', 'Exemplos:', 'Entao y'),
      code: 'line-not-recognized',
      line: 6,
    },
    {
      name: 'tabela fora dos exemplos',
      text: source('Funcionalidade: F', '@CT-001', 'Cenário: C', 'Dado x', '| y |'),
      code: 'line-not-recognized',
      line: 5,
    },
  ]

  for (const { name, text, code, line } of refusals) {
    it(`recusa ${name}, com a linha`, () => {
      assert.deepEqual(parseFeature(text), { ok: false, error: { code, line } })
    })
  }
})
