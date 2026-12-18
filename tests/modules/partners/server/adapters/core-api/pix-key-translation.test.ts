import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { createCoreApiActsClient } from '#modules/partners/server/adapters/core-api/core-api-acts.ts'
import { createCoreApiCollaboratorsClient } from '#modules/partners/server/adapters/core-api/core-api-collaborators.ts'
import { createCoreApiFinanciersClient } from '#modules/partners/server/adapters/core-api/core-api-financiers.ts'
import { createCoreApiSuppliersClient } from '#modules/partners/server/adapters/core-api/core-api-suppliers.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'
import type { PixKey, StoredPixKey } from '#shared/payment/pix-key.ts'
import { err, isOk, type Result } from '#shared/primitives/result.ts'

const BASE = 'http://core/api/v1'
const TOKEN = 'token'
const LANDLINE: PixKey = { keyType: 'phone', key: '8532221111' }

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const respondWith = (status: number, body: unknown): void => {
  globalThis.fetch = () =>
    Promise.resolve(
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }),
    )
}

const refuseWith = (code: string): void => {
  respondWith(422, { error: { code, message: code, requestId: 'r1' } })
}

const supplierInput = {
  name: 'Acme',
  email: 'c@acme.dev',
  document: '12345678000190',
  corporateName: 'Acme LTDA',
  fantasyName: 'Acme',
  serviceCategory: 'Limpeza',
  bankAccount: null,
  pixKey: LANDLINE,
  serviceRating: null,
  ratingComment: null,
}

const financierInput = {
  name: 'Fundo',
  corporateName: 'Fundo SA',
  legalRepresentative: 'Ana',
  cnpj: '12345678000190',
  telephone: '8532221111',
  address: 'Rua A, 1',
  bankAccount: null,
  pixKey: LANDLINE,
}

const actInput = {
  actNumber: '1/2026',
  name: 'Acordo',
  email: 'a@org.dev',
  cnpj: '12345678000190',
  corporateName: 'Org SA',
  fantasyName: 'Org',
  occupationArea: 'PARC' as const,
  legalRepresentative: 'Ana',
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  hasFinancialTransfer: true,
  bankAccount: null,
  pixKey: LANDLINE,
}

const collaboratorInput = {
  name: 'Ana',
  email: 'ana@org.dev',
  cpf: '11144477735',
  occupationArea: 'PARC' as const,
  role: 'Analista',
  startOfContract: '2026-01-01',
  employmentRelationship: 'CLT' as const,
  territory: null,
  bankAccount: null,
  pixKey: LANDLINE,
}

const suppliers = createCoreApiSuppliersClient(BASE)
const financiers = createCoreApiFinanciersClient(BASE)
const acts = createCoreApiActsClient(BASE)
const collaborators = createCoreApiCollaboratorsClient(BASE)

type Partner = Readonly<{
  create: () => Promise<Result<unknown, PartnersError>>
  update: () => Promise<Result<unknown, PartnersError>>
  read: () => Promise<Result<Readonly<{ pixKey: StoredPixKey | null }>, PartnersError>>
  list: () => Promise<
    Result<Readonly<{ items: readonly Readonly<{ pixKeyNeedsCorrection: boolean }>[] }>, PartnersError>
  >
  stored: Readonly<Record<string, unknown>>
}>

const PARTNERS: Readonly<Record<string, Partner>> = {
  fornecedor: {
    create: () => suppliers.create(supplierInput, TOKEN),
    update: () => suppliers.update({ ...supplierInput, id: 'p1' }, TOKEN),
    read: () => suppliers.getById('p1', TOKEN),
    list: () => suppliers.list({ page: 1, limit: 10, order: 'ASC' }, TOKEN),
    stored: { ...supplierInput, id: 'p1', active: true },
  },
  financiador: {
    create: () => financiers.create(financierInput, TOKEN),
    update: () => financiers.update({ ...financierInput, id: 'p1' }, TOKEN),
    read: () => financiers.getById('p1', TOKEN),
    list: () => financiers.list({ page: 1, limit: 10, order: 'ASC' }, TOKEN),
    stored: { ...financierInput, id: 'p1', active: true },
  },
  acordo: {
    create: () => acts.create(actInput, TOKEN),
    update: () => acts.update({ ...actInput, id: 'p1' }, TOKEN),
    read: () => acts.getById('p1', TOKEN),
    list: () => acts.list({ page: 1, limit: 10, order: 'ASC' }, TOKEN),
    stored: { ...actInput, id: 'p1', active: true, createdAt: '2026-01-01', updatedAt: '2026-01-01' },
  },
  colaborador: {
    create: () => collaborators.create(collaboratorInput, TOKEN),
    update: () => collaborators.update({ ...collaboratorInput, id: 'p1' }, TOKEN),
    read: () => collaborators.getById('p1', TOKEN),
    list: () => collaborators.list({ page: 1, limit: 10 }, TOKEN),
    stored: { ...collaboratorInput, id: 'p1', active: true, status: 'Complete' },
  },
}

for (const [name, { create, update, read, list, stored }] of Object.entries(PARTNERS)) {
  describe(`chave Pix vinda do core-api: ${name}`, () => {
    it('traduz a recusa da chave no cadastro e na edição', async () => {
      refuseWith('invalid-pix-key')

      assert.deepEqual(await create(), err('invalid-pix-key'))
      assert.deepEqual(await update(), err('invalid-pix-key'))
    })

    it('mantém como dado inválido a recusa que não é da chave', async () => {
      refuseWith('invalid-bank-agency')

      assert.deepEqual(await update(), err('validation'))
    })

    for (const needsCorrection of [true, false]) {
      it(`informa needsCorrection ${String(needsCorrection)} na chave gravada`, async () => {
        respondWith(200, { ...stored, pixKey: { ...LANDLINE, needsCorrection } })
        const result = await read()

        assert.ok(isOk(result))
        assert.deepEqual(result.value.pixKey, { ...LANDLINE, needsCorrection })
      })
    }

    it('diz na lista quais cadastros têm a chave a corrigir', async () => {
      const withKey = (pixKey: unknown) => ({ ...stored, pixKey })
      respondWith(200, {
        items: [
          withKey({ ...LANDLINE, needsCorrection: true }),
          withKey({ ...LANDLINE, needsCorrection: false }),
          withKey(null),
        ],
        meta: { itemCount: 3, totalItems: 3, itemsPerPage: 10, totalPages: 1, currentPage: 1 },
      })
      const result = await list()

      assert.ok(isOk(result))
      assert.deepEqual(
        result.value.items.map((item) => item.pixKeyNeedsCorrection),
        [true, false, false],
      )
    })

    it('lê a chave sem o aviso de correção como chave que não precisa dela', async () => {
      respondWith(200, stored)
      const result = await read()

      assert.ok(isOk(result))
      assert.deepEqual(result.value.pixKey, { ...LANDLINE, needsCorrection: false })
    })
  })
}

describe('chave Pix de acordo sem repasse', () => {
  it('não conta como pendência na lista, porque o acordo não usa a chave', async () => {
    respondWith(200, {
      items: [
        {
          ...PARTNERS.acordo?.stored,
          hasFinancialTransfer: false,
          pixKey: { ...LANDLINE, needsCorrection: true },
        },
      ],
      meta: { itemCount: 1, totalItems: 1, itemsPerPage: 10, totalPages: 1, currentPage: 1 },
    })
    const result = await acts.list({ page: 1, limit: 10, order: 'ASC' }, TOKEN)

    assert.ok(isOk(result))
    assert.equal(result.value.items[0]?.pixKeyNeedsCorrection, false)
  })
})
