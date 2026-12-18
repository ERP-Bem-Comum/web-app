import { after, before, describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { findOutdatedFlows, readFeatureFiles, writeFlows } from '../../../scripts/bdd/feature-files.ts'

const feature = (title: string): string =>
  [`Funcionalidade: ${title}`, '@CT-001', 'Cenário: C', 'Dado x'].join('\n')

describe('arquivos de cenários', () => {
  let specsDir = ''
  let featurePath = ''

  before(() => {
    specsDir = mkdtempSync(join(tmpdir(), 'bdd-'))
    const bddDir = join(specsDir, '999-exemplo', 'bdd')
    mkdirSync(bddDir, { recursive: true })
    mkdirSync(join(specsDir, '998-sem-bdd'))
    featurePath = join(bddDir, 'exemplo.feature')
    writeFileSync(featurePath, feature('Antes'))
  })

  after(() => {
    rmSync(specsDir, { recursive: true, force: true })
  })

  it('acha os arquivos .feature e a spec de cada um', () => {
    assert.deepEqual(readFeatureFiles(specsDir), [
      { path: featurePath, spec: '999', source: feature('Antes') },
    ])
  })

  it('[135 @CT-303] aponta o fluxograma que falta ou ficou desatualizado', () => {
    assert.deepEqual(findOutdatedFlows(specsDir), { ok: true, value: [featurePath] })

    assert.equal(writeFlows(specsDir).ok, true)
    assert.deepEqual(findOutdatedFlows(specsDir), { ok: true, value: [] })

    writeFileSync(featurePath, feature('Depois'))
    assert.deepEqual(findOutdatedFlows(specsDir), { ok: true, value: [featurePath] })
  })

  it('não grava nada quando um dos arquivos é recusado', () => {
    const invalidPath = join(specsDir, '999-exemplo', 'bdd', 'invalido.feature')
    writeFileSync(invalidPath, '')

    assert.deepEqual(writeFlows(specsDir), {
      ok: false,
      error: { path: invalidPath, code: 'feature-title-missing', line: 1 },
    })
    assert.deepEqual(
      readFeatureFiles(specsDir).map((file) => file.path),
      [featurePath, invalidPath],
    )
    rmSync(invalidPath)
    assert.deepEqual(findOutdatedFlows(specsDir), { ok: true, value: [featurePath] })
  })
})
