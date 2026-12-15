import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import { readScenarioExamples } from '../../../scripts/bdd/scenario-examples.ts'

const source = (...lines: readonly string[]): string => lines.join('\n')

describe('readScenarioExamples', () => {
  it('junta as linhas de todas as tabelas do cenário, com o nome da coluna', () => {
    const examples = readScenarioExamples(
      source(
        'Esquema do Cenário: Recusa',
        '  Exemplos: vazio',
        '    | entrada | erro  |',
        '    | ( )     | empty |',
        '  Exemplos: tamanho',
        '    | erro   | entrada |',
        '    | length | 123     |',
      ),
    )

    assert.deepEqual(
      examples,
      new Map([
        [
          'Recusa',
          [
            { entrada: '( )', erro: 'empty' },
            { erro: 'length', entrada: '123' },
          ],
        ],
      ]),
    )
  })

  it('inclui sem linhas o cenário que não tem tabela', () => {
    assert.deepEqual(readScenarioExamples(source('Cenário: Vazio', 'Quando x')), new Map([['Vazio', []]]))
  })

  it('separa as tabelas de cenários diferentes', () => {
    const examples = readScenarioExamples(
      source(
        'Esquema do Cenário: A',
        'Exemplos:',
        '| x |',
        '| 1 |',
        'Esquema do Cenário: B',
        'Exemplos:',
        '| y |',
        '| 2 |',
      ),
    )

    assert.deepEqual(
      examples,
      new Map([
        ['A', [{ x: '1' }]],
        ['B', [{ y: '2' }]],
      ]),
    )
  })
})
