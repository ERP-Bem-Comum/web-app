import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import {
  contractLinkOf,
  type ContractLink,
} from '#modules/financial/client/document-create/contract-link.view.ts'
import { hydrateFieldsFromDetail } from '#modules/financial/client/document-create/document-hydration.view.ts'
import { draftFormOf } from '#modules/financial/client/document-create/document-payload.view.ts'
import type { ContractCategoView } from '#modules/financial/client/document-create/document-form.view.ts'
import type { DocumentDetail } from '#modules/financial/client/data/model/document.model.ts'

import { EMPTY_DETAIL } from '../../fixtures/document-detail.ts'

const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const SAVED: DocumentDetail = {
  ...EMPTY_DETAIL,
  type: 'NFS-e',
  documentNumber: '1234',
  series: 'A1',
  supplierRef: uuid(1),
  payeeKind: 'financier',
  approverRef: uuid(2),
  contractRef: uuid(3),
  contaDebitoRef: uuid(4),
  paymentMethod: 'Boleto',
  paymentDetail: '34191.79001',
  competencia: '2026-12',
  grossValueCents: '10000',
  discountsCents: '1000',
  interestCents: '400',
  retentions: [
    { type: 'ISS', baseCents: '10000', rateBps: 500, valueCents: '500' },
    { type: 'IRRF', baseCents: '10000', rateBps: 150, valueCents: '150' },
    { type: 'INSS', baseCents: '10000', rateBps: 1100, valueCents: '1100' },
    { type: 'CSRF', baseCents: '10000', rateBps: 465, valueCents: '465' },
  ],
  registeredTaxes: [
    { type: 'CBS', baseCents: '10000', rateBps: 90, valueCents: '90' },
    { type: 'IBS_Municipal', baseCents: '10000', rateBps: 5, valueCents: '5' },
    { type: 'IBS_Estadual', baseCents: '10000', rateBps: 10, valueCents: '10' },
  ],
  issueDate: '2026-12-01',
  dueDate: '2026-12-30',
  description: 'Consultoria',
  budgetPlanRef: uuid(5),
  categoryRef: uuid(6),
  subcategoryRef: uuid(7),
  costCenterRef: uuid(8),
  programRef: uuid(9),
  version: 3,
}

const NO_CONTRACT: ContractLink = { contract: null, contractRef: undefined, inherited: null }

/** Só os campos preenchidos: para o core-api, ausente, nulo e zero são o mesmo vazio. */
const present = (form: object): object =>
  Object.fromEntries(
    Object.entries(form).filter(([, value]) => value !== undefined && value !== null && value !== '0'),
  )

const formExpectedFrom = (saved: DocumentDetail): object => {
  const { id: _a, status: _b, netValueCents: _c, payables: _d, version: _e, attachment: _f, ...form } = saved
  return present(form)
}

/** Reabre e salva sem mudar nada. */
const roundTrip = (saved: DocumentDetail): object => {
  const fields = hydrateFieldsFromDetail(saved)
  return present(
    draftFormOf({ fields, link: contractLinkOf(fields, [], saved), payeeKind: undefined, saved }),
  )
}

describe('reabrir um rascunho', () => {
  it('[136 @CT-001] preenche todos os campos da tela', () => {
    const fields = hydrateFieldsFromDetail(SAVED)

    assert.equal(fields.series, 'A1')
    assert.equal(fields.discounts, '10,00')
    assert.equal(fields.jurosMulta, '4,00')
    assert.equal(fields.contaDebitoRef, uuid(4))
    assert.equal(fields.approverRef, uuid(2))
    assert.equal(fields.contractRef, uuid(3))
    assert.equal(fields.planoOrcamentario, uuid(5))
    assert.equal(fields.categoryRef, uuid(6))
    assert.equal(fields.subcategoryRef, uuid(7))
    assert.equal(fields.costCenterRef, uuid(8))
    assert.equal(fields.programRef, uuid(9))
    assert.deepEqual(fields.retentions, {
      iss: '5,00',
      irrf: '1,50',
      inss: '11,00',
      pis: '4,65',
      cofins: '',
      csll: '',
    })
    assert.deepEqual(fields.reformaTributaria, { cbs: '0,90', ibsMunicipal: '0,05', ibsEstadual: '0,10' })
  })

  it('valor zerado aparece como campo vazio', () => {
    const fields = hydrateFieldsFromDetail(EMPTY_DETAIL)

    assert.equal(fields.discounts, '')
    assert.equal(fields.jurosMulta, '')
    assert.equal(fields.retentions.iss, '')
  })

  it('a chave de acesso da DANFE volta', () => {
    const accessKey = '3'.repeat(44)
    assert.equal(hydrateFieldsFromDetail({ ...SAVED, type: 'DANFE', accessKey }).accessKey, accessKey)
  })

  it('documento de um core-api sem retenções no detalhe usa as dos títulos', () => {
    const child = {
      id: 'p1',
      kind: 'Child',
      retentionType: 'ISS',
      valueCents: '500',
      status: 'Aberto',
      paymentMethodChangedAt: null,
    } as const
    const fields = hydrateFieldsFromDetail({
      ...SAVED,
      status: 'Aberto',
      retentions: [],
      payables: [child],
    })

    assert.equal(fields.retentions.iss, '5,00')
  })
})

describe('salvar um rascunho reaberto', () => {
  it('[136 @CT-002] sem mudar nada, envia tudo o que estava salvo', () => {
    assert.deepEqual(roundTrip(SAVED), formExpectedFrom(SAVED))
  })

  it('[136 @CT-002] mantém o que a tela não mostra separado', () => {
    const saved: DocumentDetail = { ...SAVED, sourceDiscountsCents: '300', penaltyCents: '200' }
    const fields = hydrateFieldsFromDetail(saved)

    assert.equal(fields.discounts, '13,00')
    assert.equal(fields.jurosMulta, '6,00')
    assert.deepEqual(roundTrip(saved), formExpectedFrom(saved))
  })

  it('[136 @CT-002] mantém os impostos que não têm campo na tela', () => {
    const saved: DocumentDetail = {
      ...SAVED,
      type: 'DANFE',
      accessKey: '3'.repeat(44),
      retentions: [],
      registeredTaxes: [{ type: 'ICMS', baseCents: '9000', rateBps: 1800, valueCents: '1620' }],
    }
    assert.deepEqual(roundTrip(saved), formExpectedFrom(saved))
  })

  it('[136 @CT-002] mantém base e alíquota que a tela calcularia de outro jeito', () => {
    const saved: DocumentDetail = {
      ...SAVED,
      retentions: [{ type: 'INSS', baseCents: '5000', rateBps: 1100, valueCents: '550' }],
      registeredTaxes: [{ type: 'CBS', baseCents: '5000', rateBps: 90, valueCents: '45' }],
    }
    assert.deepEqual(roundTrip(saved), formExpectedFrom(saved))
  })

  const edit = (saved: DocumentDetail, changes: Partial<ReturnType<typeof hydrateFieldsFromDetail>>) => {
    const fields = { ...hydrateFieldsFromDetail(saved), ...changes }
    return draftFormOf({ fields, link: NO_CONTRACT, payeeKind: undefined, saved })
  }

  it('mudar o valor recalcula base e alíquota', () => {
    const form = edit(SAVED, { grossValue: '200,00' })
    assert.deepEqual(form.retentions[0], {
      type: 'ISS',
      baseCents: '20000',
      rateBps: 250,
      valueCents: '500',
    })
  })

  it('mudar o desconto e os juros envia um valor só de cada', () => {
    const saved: DocumentDetail = { ...SAVED, sourceDiscountsCents: '300', penaltyCents: '200' }
    const form = edit(saved, { discounts: '7,00', jurosMulta: '1,00' })

    assert.equal(form.discountsCents, '700')
    assert.equal(form.sourceDiscountsCents, undefined)
    assert.equal(form.interestCents, '100')
    assert.equal(form.penaltyCents, undefined)
  })

  it('[136 @CT-004] campo apagado não é enviado', () => {
    const form = edit(SAVED, { description: '', series: ' ', discounts: '' })

    assert.equal(form.description, undefined)
    assert.equal(form.series, undefined)
    assert.equal(form.discountsCents, undefined)
  })

  it('trocar o tipo descarta os impostos do tipo anterior', () => {
    const saved: DocumentDetail = {
      ...SAVED,
      type: 'DANFE',
      registeredTaxes: [{ type: 'ICMS', baseCents: '9000', rateBps: 1800, valueCents: '1620' }],
    }
    assert.deepEqual(edit(saved, { type: 'Fatura' }).registeredTaxes, [])
  })

  it('trocar o fornecedor descarta o tipo de favorecido do anterior', () => {
    assert.equal(edit(SAVED, {}).payeeKind, 'financier')
    assert.equal(edit(SAVED, { supplierRef: uuid(99) }).payeeKind, undefined)
  })

  it('rascunho novo não tem de onde trazer nada', () => {
    const fields = hydrateFieldsFromDetail(EMPTY_DETAIL)
    const form = draftFormOf({ fields, link: NO_CONTRACT, payeeKind: 'supplier', saved: null })

    assert.deepEqual(present(form), { payeeKind: 'supplier', retentions: [], registeredTaxes: [] })
  })
})

const contract = (ref: string, programRef: string): ContractCategoView => ({
  ref,
  number: ref,
  isServiceOrder: false,
  centroCusto: '',
  categoria: '',
  programa: '',
  planoOrcamentario: '',
  programRef,
  budgetPlanRef: uuid(70),
  costCenterRef: null,
  categoryRef: null,
  subcategoryRef: null,
})

describe('contrato do documento', () => {
  const A = contract(uuid(3), uuid(60))
  const B = contract(uuid(31), uuid(61))
  const fields = hydrateFieldsFromDetail(SAVED)

  it('documento novo herda o primeiro contrato do fornecedor', () => {
    const link = contractLinkOf({ ...fields, contractRef: '' }, [B, A], null)
    assert.deepEqual(link, { contract: B, contractRef: B.ref, inherited: B })
  })

  it('contrato já salvo não sobrescreve a categorização do rascunho', () => {
    assert.deepEqual(contractLinkOf(fields, [B, A], SAVED), {
      contract: A,
      contractRef: A.ref,
      inherited: null,
    })
  })

  it('contrato salvo que saiu da lista continua no documento', () => {
    assert.deepEqual(contractLinkOf(fields, [B], SAVED), {
      contract: null,
      contractRef: A.ref,
      inherited: null,
    })
  })

  it('rascunho salvo sem contrato não ganha um ao reabrir', () => {
    const saved = { ...SAVED, contractRef: null }
    assert.deepEqual(contractLinkOf(hydrateFieldsFromDetail(saved), [B], saved), {
      contract: null,
      contractRef: undefined,
      inherited: null,
    })
  })

  it('trocar o contrato ou o fornecedor do rascunho volta a herdar', () => {
    assert.equal(contractLinkOf({ ...fields, contractRef: B.ref }, [A, B], SAVED).inherited, B)
    const changed = { ...fields, supplierRef: uuid(99), contractRef: '' }
    assert.equal(contractLinkOf(changed, [B], SAVED).inherited, B)
  })

  it('voltar ao fornecedor salvo recupera o contrato dele', () => {
    assert.equal(contractLinkOf({ ...fields, contractRef: '' }, [B, A], SAVED).contractRef, A.ref)
  })

  it('o contrato herdado completa programa e plano, sem trocar o que foi escolhido', () => {
    const link = { contract: B, contractRef: B.ref, inherited: B }
    const empty = { ...fields, programRef: '', planoOrcamentario: '' }
    const form = draftFormOf({ fields: empty, link, payeeKind: undefined, saved: null })
    assert.equal(form.contractRef, B.ref)
    assert.equal(form.programRef, uuid(61))
    assert.equal(form.budgetPlanRef, uuid(70))

    const chosen = draftFormOf({ fields, link, payeeKind: undefined, saved: null })
    assert.equal(chosen.programRef, uuid(9))
    assert.equal(chosen.budgetPlanRef, uuid(5))
  })
})
