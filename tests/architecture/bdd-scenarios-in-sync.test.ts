import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { findOutdatedFlows, readFeatureFiles } from '../../scripts/bdd/feature-files.ts'
import { parseFeature } from '../../scripts/bdd/gherkin.ts'
import { findCoverageGaps } from '../../scripts/bdd/scenario-coverage.ts'

const root = join(import.meta.dirname, '..', '..')
const specsDir = join(root, 'specs')

const testSources = readdirSync(join(root, 'tests'), { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(test|spec)\.tsx?$/.test(entry.name))
  .map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8'))

describe('arquitetura: cenários BDD em dia', () => {
  it('todo fluxograma corresponde ao seu .feature (rode pnpm bdd:flow)', () => {
    assert.deepEqual(findOutdatedFlows(specsDir), { ok: true, value: [] })
  })

  it('todo cenário tem teste com o título [spec @CT-nnn] ou está marcado com @pendente', () => {
    const scenarios = readFeatureFiles(specsDir).flatMap(({ path, spec, source }) => {
      const feature = parseFeature(source)
      assert.ok(feature.ok, path)
      return feature.value.scenarios.map(({ id, pending }) => ({ spec, id, pending }))
    })

    assert.deepEqual(findCoverageGaps(scenarios, testSources), {
      uncovered: [],
      stalePending: [],
      duplicated: [],
    })
  })
})
