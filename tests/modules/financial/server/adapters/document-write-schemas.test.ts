import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import {
  CreateDocumentInputSchema,
  DocumentIdentitySchema,
  DraftWriteInputSchema,
} from '#modules/financial/server/adapters/financial.io-schemas.ts'

const REF = '00000000-0000-4000-8000-000000000001'

const COMPLETE_FORM = {
  type: 'NFS-e',
  documentNumber: '1234',
  series: 'A1',
  supplierRef: REF,
  payeeKind: 'supplier',
  approverRef: REF,
  contractRef: REF,
  budgetPlanRef: REF,
  categoryRef: REF,
  subcategoryRef: REF,
  costCenterRef: REF,
  programRef: REF,
  contaDebitoRef: REF,
  accessKey: '1'.repeat(44),
  paymentDetail: 'detalhe',
  competencia: '2026-12',
  paymentMethod: 'PIX',
  grossValueCents: '10000',
  sourceDiscountsCents: '100',
  discountsCents: '1000',
  penaltyCents: '200',
  interestCents: '400',
  retentions: [{ type: 'ISS', baseCents: '10000', rateBps: 500, valueCents: '500' }],
  registeredTaxes: [{ type: 'ICMS', baseCents: '10000', rateBps: 90, valueCents: '90' }],
  issueDate: '2026-12-01',
  dueDate: '2026-12-30',
  description: 'Consultoria',
}

describe('entrada da gravação de documento', () => {
  it('[136 @CT-002] nenhum campo do rascunho se perde na validação', () => {
    const input = { id: REF, version: 3, form: COMPLETE_FORM }
    assert.deepEqual(DraftWriteInputSchema.parse(input), input)
  })

  it('o lançamento aceita os mesmos campos do rascunho', () => {
    const input = { ...COMPLETE_FORM, asDraft: true }
    assert.deepEqual(CreateDocumentInputSchema.parse(input), input)
  })

  it('rascunho vazio é válido', () => {
    const input = { id: REF, version: 0, form: { retentions: [], registeredTaxes: [] } }
    assert.deepEqual(DraftWriteInputSchema.parse(input), input)
  })

  it('a versão aberta é obrigatória', () => {
    assert.equal(DraftWriteInputSchema.safeParse({ id: REF, form: COMPLETE_FORM }).success, false)
  })

  it('a identidade da nota exige o tipo', () => {
    assert.equal(DocumentIdentitySchema.safeParse({ documentNumber: '1' }).success, false)
    assert.equal(DocumentIdentitySchema.safeParse({ type: 'NFS-e', documentNumber: '1' }).success, true)
  })
})
