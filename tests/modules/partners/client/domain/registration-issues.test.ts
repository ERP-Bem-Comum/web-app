import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { registrationIssues } from '#modules/partners/client/domain/registration-issues.ts'
import type { StoredPixKey } from '#shared/payment/pix-key.ts'

const issuesOf = (keyType: StoredPixKey['keyType'], key: string, needsCorrection = false) =>
  registrationIssues({ pixKey: { keyType, key, needsCorrection } })

describe('registrationIssues', () => {
  it('não vê pendência em cadastro sem chave Pix', () => {
    assert.deepEqual(registrationIssues({ pixKey: null }), [])
  })

  it('não vê pendência em chave que o core-api e a tela aceitam', () => {
    assert.deepEqual(issuesOf('phone', '+5585999999999'), [])
    assert.deepEqual(issuesOf('cpf', '111.444.777-35'), [])
  })

  it('exige a correção da chave que o core-api recusaria, com o motivo', () => {
    assert.deepEqual(issuesOf('phone', '8532221111', true), [
      { field: 'pix-key', level: 'required', reason: 'invalid-pix-key' },
    ])
    assert.deepEqual(issuesOf('phone', '20999999999', true), [
      { field: 'pix-key', level: 'required', reason: 'telephone-unknown-area-code' },
    ])
  })

  it('segue o core-api quando ele aponta uma chave que a regra da tela aceitaria', () => {
    assert.deepEqual(issuesOf('email', 'financeiro@acme.dev', true), [
      { field: 'pix-key', level: 'required', reason: 'invalid-pix-key' },
    ])
  })

  it('só recomenda a correção da chave que o core-api aceita e a tela recusaria', () => {
    assert.deepEqual(issuesOf('cpf', '111.444.777-00'), [
      { field: 'pix-key', level: 'recommended', reason: 'invalid-cpf' },
    ])
  })
})
