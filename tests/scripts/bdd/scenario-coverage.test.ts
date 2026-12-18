import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import { findCoverageGaps, type SpecScenario } from '../../../scripts/bdd/scenario-coverage.ts'

const inSpec = (id: string, pending = false): SpecScenario => ({ spec: '999', id, pending })

const NO_GAPS = { uncovered: [], stalePending: [], duplicated: [] }

describe('findCoverageGaps', () => {
  it('[135 @CT-304] aponta o cenário sem teste com o seu identificador', () => {
    assert.deepEqual(findCoverageGaps([inSpec('@CT-001')], ["it('salva', () => {})"]), {
      ...NO_GAPS,
      uncovered: ['999 @CT-001'],
    })
  })

  it('aceita o identificador no título de it, test ou describe', () => {
    const scenarios = [inSpec('@CT-001'), inSpec('@CT-002'), inSpec('@CT-003')]
    const tests = ["it('[999 @CT-001] a')", 'test(`[999 @CT-002] b`)', 'describe(\n  "[999 @CT-003] c")']

    assert.deepEqual(findCoverageGaps(scenarios, tests), NO_GAPS)
  })

  it('não aceita o identificador de outra spec nem fora do título', () => {
    const tests = ["it('[998 @CT-001] a')", "const id = '[999 @CT-001]'"]

    assert.deepEqual(findCoverageGaps([inSpec('@CT-001')], tests).uncovered, ['999 @CT-001'])
  })

  it('dispensa o cenário pendente enquanto ele não tem teste', () => {
    assert.deepEqual(findCoverageGaps([inSpec('@CT-001', true)], []), NO_GAPS)
  })

  it('aponta o cenário que tem teste e continua pendente', () => {
    assert.deepEqual(findCoverageGaps([inSpec('@CT-001', true)], ["it('[999 @CT-001] a')"]), {
      ...NO_GAPS,
      stalePending: ['999 @CT-001'],
    })
  })

  it('aponta uma vez o identificador repetido na mesma spec', () => {
    const scenarios = [inSpec('@CT-001'), inSpec('@CT-001'), { ...inSpec('@CT-001'), spec: '998' }]
    const tests = ["it('[999 @CT-001] a')", "it('[998 @CT-001] b')"]

    assert.deepEqual(findCoverageGaps(scenarios, tests), { ...NO_GAPS, duplicated: ['999 @CT-001'] })
  })
})
