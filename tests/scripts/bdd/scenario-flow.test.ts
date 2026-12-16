import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import type { Scenario, Step } from '../../../scripts/bdd/gherkin.ts'
import { renderFlowchart } from '../../../scripts/bdd/mermaid.ts'
import { growScenarioTree } from '../../../scripts/bdd/scenario-tree.ts'

const given = (text: string): Step => ({ kind: 'given', text })
const when = (text: string): Step => ({ kind: 'when', text })
const then = (text: string): Step => ({ kind: 'then', text })

const scenario = (id: string, ...steps: readonly Step[]): Scenario => ({
  id,
  title: `Título ${id}`,
  pending: false,
  steps,
})

describe('growScenarioTree', () => {
  it('[135 @CT-301] junta os passos iguais do começo e divide no primeiro diferente', () => {
    const saves = scenario('@CT-001', given('cadastro'), when('salvo'), then('registrado'))
    const cancels = scenario('@CT-002', given('cadastro'), when('cancelo'))

    assert.deepEqual(growScenarioTree([saves, cancels]), {
      endings: [],
      branches: [
        {
          step: given('cadastro'),
          next: {
            endings: [],
            branches: [
              {
                step: when('salvo'),
                next: {
                  endings: [],
                  branches: [{ step: then('registrado'), next: { endings: [saves], branches: [] } }],
                },
              },
              { step: when('cancelo'), next: { endings: [cancels], branches: [] } },
            ],
          },
        },
      ],
    })
  })

  it('não junta passos de mesmo texto e papéis diferentes', () => {
    const tree = growScenarioTree([scenario('@CT-001', given('x')), scenario('@CT-002', when('x'))])

    assert.equal(tree.branches.length, 2)
  })
})

describe('renderFlowchart', () => {
  it('desenha cada papel com uma forma e termina no cenário', () => {
    const tree = growScenarioTree([scenario('@CT-001', given('a'), when('b'), then('c'))])

    assert.equal(
      renderFlowchart(tree),
      [
        'flowchart TD',
        '  n1["a"]',
        '  n2(["b"])',
        '  n1 --> n2',
        '  n3[/"c"/]',
        '  n2 --> n3',
        '  n4{{"@CT-001 · Título @CT-001"}}',
        '  n3 --> n4',
      ].join('\n'),
    )
  })

  it('escapa o que o Mermaid interpretaria', () => {
    const tree = growScenarioTree([scenario('@CT-001', when('informo "<chave>" #1'))])

    assert.match(renderFlowchart(tree), /n1\(\["informo #quot;#lt;chave#gt;#quot; #35;1"\]\)/)
  })
})
