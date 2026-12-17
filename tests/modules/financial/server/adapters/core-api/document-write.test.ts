import { afterEach, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { createCoreApiFinancialClient } from '#modules/financial/server/adapters/core-api/core-api-financial.ts'
import { detailToModel } from '#modules/financial/server/adapters/core-api/financial.mappers.ts'
import type { DraftForm, WriteRejection } from '#modules/financial/server/domain/document-write.io.ts'
import { isErr, isOk } from '#shared/primitives/result.ts'

const BASE = 'http://core-api.test/api/v2/financial'
const ID = '00000000-0000-4000-8000-000000000001'
const EXISTING_ID = '00000000-0000-4000-8000-000000000002'

type Call = Readonly<{ method: string; url: string; body: unknown }>
type Reply = Readonly<{ status: number; body: unknown }>

const FORM: DraftForm = {
  type: 'NFS-e',
  documentNumber: '1234',
  series: 'A1',
  grossValueCents: '10000',
  retentions: [{ type: 'ISS', baseCents: '10000', rateBps: 500, valueCents: '500' }],
  registeredTaxes: [],
}

/** Documento como o `GET /financial/documents/:id` do core-api o devolve. */
const STORED = {
  id: ID,
  status: 'Draft',
  type: 'NFS-e',
  documentNumber: '1234',
  series: 'A1',
  supplierRef: 'supplier-1',
  payeeKind: 'financier',
  approverRef: 'approver-1',
  contractRef: 'contract-1',
  budgetPlanRef: 'plan-1',
  categoryRef: 'category-1',
  subcategoryRef: 'subcategory-1',
  costCenterRef: 'cost-center-1',
  programRef: 'program-1',
  paymentMethod: 'PIX',
  paymentDetail: 'detalhe',
  competencia: '2026-12',
  grossValueCents: '10000',
  sourceDiscountsCents: '100',
  discountsCents: '1000',
  penaltyCents: '200',
  interestCents: '400',
  retentions: FORM.retentions,
  registeredTaxes: [{ type: 'CBS', baseCents: '10000', rateBps: 90, valueCents: '90' }],
  netValueCents: null,
  issueDate: '2026-12-01',
  dueDate: '2026-12-30',
  description: 'Consultoria',
  accessKey: null,
  contaDebitoRef: 'account-1',
  payables: [],
  version: 3,
  payeeBank: null,
  attachment: null,
}

const realFetch = globalThis.fetch
let calls: Call[] = []
let reply: Reply = { status: 200, body: STORED }

beforeEach(() => {
  calls = []
  reply = { status: 200, body: STORED }
  globalThis.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : input.toString()
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : null
    calls.push({ method: init?.method ?? 'GET', url, body })
    return Promise.resolve(
      new Response(reply.status === 204 ? null : JSON.stringify(reply.body), { status: reply.status }),
    )
  }
})

afterEach(() => {
  globalThis.fetch = realFetch
})

const client = createCoreApiFinancialClient(BASE)

const refuse = (status: number, reasons: object = {}, message = 'Recusado.'): void => {
  reply = { status, body: { error: { code: 'qualquer', message, requestId: 'r', ...reasons } } }
}

describe('detalhe do documento', () => {
  it('[136 @CT-001] traz todos os campos que o core-api devolve', () => {
    const detail = detailToModel(STORED)

    assert.ok(isOk(detail))
    const { payeeBank: _payeeBank, status: _status, ...fields } = STORED
    assert.deepEqual(detail.value, { ...fields, status: 'Rascunho' })
  })

  it('core-api anterior ao ciclo do rascunho: os campos novos ficam vazios', () => {
    const {
      series: _a,
      payeeKind: _b,
      retentions: _c,
      registeredTaxes: _d,
      discountsCents: _e,
      contaDebitoRef: _f,
      ...old
    } = STORED
    const detail = detailToModel(old)

    assert.ok(isOk(detail))
    assert.equal(detail.value.series, null)
    assert.equal(detail.value.payeeKind, null)
    assert.equal(detail.value.discountsCents, '0')
    assert.equal(detail.value.contaDebitoRef, null)
    assert.deepEqual(detail.value.retentions, [])
    assert.deepEqual(detail.value.registeredTaxes, [])
  })

  it('imposto que a tela não conhece é erro: salvar de novo o apagaria', () => {
    const unknown = [{ type: 'NOVO', baseCents: '1', rateBps: 1, valueCents: '1' }]

    assert.deepEqual(detailToModel({ ...STORED, retentions: unknown }), { ok: false, error: 'server' })
    assert.deepEqual(detailToModel({ ...STORED, registeredTaxes: unknown }), { ok: false, error: 'server' })
  })
})

describe('gravação do rascunho', () => {
  it('[136 @CT-003] salvar de novo usa PUT no mesmo documento, com a versão aberta', async () => {
    const saved = await client.updateDraft({ id: ID, version: 3, form: FORM }, 'token')

    assert.ok(isOk(saved))
    assert.deepEqual(calls, [
      { method: 'PUT', url: `${BASE}/documents/${ID}/draft`, body: { version: 3, ...FORM } },
    ])
  })

  it('[136 @CT-201] concluir usa POST no mesmo documento, com a versão e o formulário', async () => {
    const submitted = await client.submitDraft({ id: ID, version: 3, form: FORM }, 'token')

    assert.ok(isOk(submitted))
    assert.deepEqual(calls, [
      { method: 'POST', url: `${BASE}/documents/${ID}/submit`, body: { version: 3, ...FORM } },
    ])
  })
})

type Write = Readonly<{ name: string; run: () => Promise<WriteRejection | null> }>

const rejectionOf = async (
  result: Promise<Readonly<{ ok: true }> | Readonly<{ ok: false; error: WriteRejection }>>,
): Promise<WriteRejection | null> => {
  const settled = await result
  return settled.ok ? null : settled.error
}

const DRAFT_WRITES: readonly Write[] = [
  {
    name: 'salvar de novo',
    run: () => rejectionOf(client.updateDraft({ id: ID, version: 3, form: FORM }, 'token')),
  },
  {
    name: 'concluir',
    run: () => rejectionOf(client.submitDraft({ id: ID, version: 3, form: FORM }, 'token')),
  },
  { name: 'excluir', run: () => rejectionOf(client.cancel({ id: ID, version: 3 }, 'token')) },
]

for (const { name, run } of DRAFT_WRITES) {
  describe(`recusa ao ${name}`, () => {
    it('[136 @CT-401] alterado por outra pessoa', async () => {
      refuse(409, { conflictReason: 'changed-by-other' })
      assert.deepEqual(await run(), { kind: 'changed-by-other' })
    })

    it('[136 @CT-401] já concluído', async () => {
      refuse(409, { conflictReason: 'already-submitted' })
      assert.deepEqual(await run(), { kind: 'already-submitted' })
    })

    it('[136 @CT-401] excluído', async () => {
      refuse(404)
      assert.deepEqual(await run(), { kind: 'deleted' })
    })

    it('rota que não existe no core-api não é documento excluído', async () => {
      refuse(404, {}, 'Route not found')
      assert.deepEqual(await run(), { kind: 'failure', error: 'server', message: null })
    })

    it('conflito sem motivo conhecido leva a mensagem do core-api', async () => {
      refuse(409, { conflictReason: 'motivo-novo' }, 'Operação não permitida.')
      assert.deepEqual(await run(), {
        kind: 'failure',
        error: 'conflict',
        message: 'Operação não permitida.',
      })
    })

    it('mensagem técnica de validação e de falha interna não chega à tela', async () => {
      refuse(400, {}, 'Request validation failed')
      assert.deepEqual(await run(), { kind: 'failure', error: 'validation', message: null })
      refuse(503, {}, 'An internal error occurred')
      assert.deepEqual(await run(), { kind: 'failure', error: 'server', message: null })
    })

    it('core-api fora do ar', async () => {
      globalThis.fetch = () => Promise.reject(new Error('fora do ar'))
      assert.deepEqual(await run(), { kind: 'failure', error: 'connectivity', message: null })
    })
  })
}

const LAUNCHES: readonly Write[] = [
  { name: 'lançar direto', run: () => rejectionOf(client.create(FORM, 'token')) },
  {
    name: 'concluir um rascunho',
    run: () => rejectionOf(client.submitDraft({ id: ID, version: 3, form: FORM }, 'token')),
  },
]

for (const { name, run } of LAUNCHES) {
  describe(`recusa ao ${name}`, () => {
    it('[136 @CT-302] nota já lançada diz qual é o documento', async () => {
      refuse(409, {
        conflictReason: 'duplicate',
        duplicateReason: 'number',
        existingDocumentId: EXISTING_ID,
      })
      assert.deepEqual(await run(), { kind: 'duplicate', existingDocumentId: EXISTING_ID })
    })

    it('[136 @CT-302] nota já lançada sem o documento conhecido', async () => {
      refuse(409, { conflictReason: 'duplicate' })
      assert.deepEqual(await run(), { kind: 'duplicate', existingDocumentId: null })
    })

    it('[136 @CT-403] conta-débito encerrada ou inexistente', async () => {
      refuse(422, { rejectionReason: 'debit-account-closed' })
      assert.deepEqual(await run(), { kind: 'debit-account-closed' })
      refuse(422, { rejectionReason: 'debit-account-not-found' })
      assert.deepEqual(await run(), { kind: 'debit-account-not-found' })
    })

    it('[136 @CT-402] incompleto diz quais campos faltam, ignorando nome desconhecido', async () => {
      refuse(422, { rejectionReason: 'incomplete', missingFields: ['dueDate', 'novo', 'supplierRef'] })
      assert.deepEqual(await run(), { kind: 'incomplete', missingFields: ['dueDate', 'supplierRef'] })
    })
  })
}

describe('lançar direto', () => {
  it('404 não vira documento excluído, porque ainda não há documento', async () => {
    refuse(404)
    const created = await client.create(FORM, 'token')
    assert.ok(isErr(created))
    assert.deepEqual(created.error, { kind: 'failure', error: 'not-found', message: null })
  })
})

describe('conferir se a nota já foi lançada', () => {
  const NOTE = { type: 'NFS-e', supplierRef: 'supplier-1', documentNumber: '1234', series: 'A1' } as const

  it('[136 @CT-101] envia só a identidade da nota e devolve o documento existente', async () => {
    reply = {
      status: 200,
      body: { duplicate: true, reason: 'number', existingDocumentId: EXISTING_ID, message: 'Aviso.' },
    }

    const found = await client.findDuplicate(NOTE, 'token')

    assert.deepEqual(found, { ok: true, value: { existingDocumentId: EXISTING_ID } })
    const url = new URL(calls[0]?.url ?? '')
    assert.equal(url.pathname, '/api/v2/financial/documents/duplicate-check')
    assert.deepEqual(Object.fromEntries(url.searchParams), NOTE)
  })

  it('[136 @CT-102] nota que só tem rascunho não é duplicata', async () => {
    reply = {
      status: 200,
      body: { duplicate: false, reason: null, existingDocumentId: null, message: null },
    }
    assert.deepEqual(await client.findDuplicate(NOTE, 'token'), { ok: true, value: null })
  })

  it('[136 @CT-103] servidor sem como conferir', async () => {
    refuse(503)
    assert.deepEqual(await client.findDuplicate(NOTE, 'token'), { ok: false, error: 'server' })
  })
})
