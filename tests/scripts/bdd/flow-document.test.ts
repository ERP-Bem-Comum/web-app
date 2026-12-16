import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import { renderFlowDocument } from '../../../scripts/bdd/flow-document.ts'

const SOURCE = ['Funcionalidade: Chave Pix', '@CT-001', 'Cenário: Celular', 'Quando salvo'].join('\n')

describe('renderFlowDocument', () => {
  it('gera o documento com o título, a origem e o fluxograma', () => {
    assert.deepEqual(renderFlowDocument('chave-pix.feature', SOURCE), {
      ok: true,
      value: [
        '# Chave Pix',
        '',
        'Gerado de `chave-pix.feature` por `pnpm bdd:flow`. Não editar à mão.',
        '',
        '```mermaid',
        'flowchart TD',
        '  n1(["salvo"])',
        '  n2{{"@CT-001 · Celular"}}',
        '  n1 --> n2',
        '```',
        '',
      ].join('\n'),
    })
  })

  it('[135 @CT-302] gera sempre o mesmo documento para a mesma origem', () => {
    assert.deepEqual(
      renderFlowDocument('chave-pix.feature', SOURCE),
      renderFlowDocument('chave-pix.feature', SOURCE),
    )
  })

  it('repassa a recusa da leitura', () => {
    assert.deepEqual(renderFlowDocument('vazio.feature', ''), {
      ok: false,
      error: { code: 'feature-title-missing', line: 1 },
    })
  })
})
