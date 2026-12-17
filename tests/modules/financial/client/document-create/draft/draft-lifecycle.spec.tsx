import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'

import type { CreateDocumentInput } from '#modules/financial/client/data/model/document.model.ts'
import { ok } from '#shared/primitives/result.ts'

import {
  COMPLETE_DRAFT,
  createFakeServer,
  openScreen,
  waitForDocument,
  type FakeServer,
} from './draft-fixture.tsx'

const backend = vi.hoisted(() => ({ current: null as unknown }))
const navigate = vi.hoisted(() => vi.fn())

const server = (): FakeServer => backend.current as FakeServer

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({ children }: { children: string }) => <a href="/">{children}</a>,
}))

vi.mock('#modules/financial/client/data/repository/financial.repository.instance.ts', () => ({
  financialRepository: {
    create: (input: CreateDocumentInput) => server().create(input),
    getById: (id: string) => server().getById(id),
  },
}))

vi.mock('#modules/financial/client/data/repository/reconciliation.repository.instance.ts', () => ({
  reconciliationRepository: {
    listAccounts: () =>
      Promise.resolve(
        ok([
          {
            id: 'account-1',
            alias: 'Principal',
            bankName: 'Bradesco',
            accountNumber: '1',
            accountDv: '2',
            status: 'Active',
          },
        ]),
      ),
    getReferences: () => Promise.resolve(ok({ categories: [], costCenters: [] })),
  },
}))

vi.mock('#modules/partners/public-api/index.ts', () => ({
  listAllPartnersFn: () =>
    Promise.resolve({
      ok: true,
      data: [{ id: 'supplier-1', name: 'Acme', document: '11222333000181', kind: 'supplier', active: true }],
    }),
  getSupplierFn: () => Promise.resolve({ ok: false, error: 'not-found' }),
}))

vi.mock('#modules/contracts/public-api/index.ts', () => ({
  listContractsFn: () => Promise.resolve({ ok: true, data: { items: [] } }),
}))

vi.mock('#modules/programs/public-api/index.ts', () => ({
  listProgramsFn: () => Promise.resolve({ ok: false, error: 'server' }),
}))

vi.mock('#modules/budget-plans/public-api/index.ts', () => ({
  listBudgetPlansFn: () => Promise.resolve({ ok: false, error: 'server' }),
  getBudgetPlanDetailFn: () => Promise.resolve({ ok: false, error: 'server' }),
}))

vi.mock('#modules/auth/public-api/index.ts', () => ({
  listApproversFn: () => Promise.resolve([{ id: 'approver-1', name: 'Alessandra' }]),
}))

beforeEach(() => {
  backend.current = createFakeServer()
})

afterEach(() => {
  cleanup()
  navigate.mockReset()
})

const store = async (input: CreateDocumentInput): Promise<string> => {
  const stored = await server().create(input)
  if (!stored.ok) throw new Error(`preparo do teste: ${stored.error}`)
  return stored.value.id
}

const reopen = async (id: string): Promise<void> => {
  openScreen(id)
  await waitForDocument(COMPLETE_DRAFT.documentNumber ?? '')
}

const button = (name: RegExp): HTMLElement => screen.getByRole('button', { name })

const field = (label: string): HTMLElement => screen.getByLabelText(label)

const DESCRIPTION = '#fin-desc'
const DUE_DATE = '#fin-venc'
const GROSS_VALUE = '#fin-bruto'

const type = (selector: string, value: string): void => {
  const input = document.querySelector(selector)
  if (input === null) throw new Error(`campo ausente: ${selector}`)
  fireEvent.change(input, { target: { value } })
}

const save = async (name: RegExp): Promise<void> => {
  fireEvent.click(button(name))
  await waitFor(() => {
    expect(navigate).toHaveBeenCalled()
  })
}

const SAVE_DRAFT = /^Salvar rascunho/
const SAVE_DOCUMENT = /^Salvar Documento/

const statuses = (): readonly string[] =>
  server()
    .documents()
    .map(({ detail }) => detail.status)

const lastSent = (): CreateDocumentInput | undefined => server().documents().at(-1)?.sent

describe('rascunho: o que a tela já faz', () => {
  it('[136 @CT-005] nota já lançada não impede salvar o rascunho', async () => {
    await store({ ...COMPLETE_DRAFT, asDraft: false })
    const draft = await store(COMPLETE_DRAFT)

    await reopen(draft)
    await save(SAVE_DRAFT)

    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('[136 @CT-203] concluir sem conta-débito deixa o documento Aberto', async () => {
    const draft = await store({ ...COMPLETE_DRAFT, contaDebitoRef: undefined })

    await reopen(draft)
    await save(SAVE_DOCUMENT)

    expect(statuses()).toContain('Aberto')
  })

  it('[136 @CT-301] o rascunho de um colega não impede o lançamento', async () => {
    const mine = await store(COMPLETE_DRAFT)
    await store(COMPLETE_DRAFT)

    await reopen(mine)
    await save(SAVE_DOCUMENT)

    expect(statuses()).toContain('Aberto')
  })

  it('[136 @CT-303] a recusa do servidor aparece quando só os zeros à esquerda mudam', async () => {
    await store({ ...COMPLETE_DRAFT, series: undefined, asDraft: false })
    const draft = await store({ ...COMPLETE_DRAFT, documentNumber: '001234', series: undefined })

    openScreen(draft)
    await waitForDocument('001234')
    fireEvent.click(button(SAVE_DOCUMENT))

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(statuses()).toEqual(['Aberto', 'Rascunho'])
  })

  it('[136 @CT-402] rascunho sem vencimento não é concluído', async () => {
    const draft = await store({ ...COMPLETE_DRAFT, dueDate: undefined })

    await reopen(draft)

    expect(button(SAVE_DOCUMENT)).toHaveProperty('disabled', true)
    expect(screen.getByText('Data de vencimento informada')).toBeTruthy()
  })

  it('[136 @CT-405] dois cliques em Salvar Documento criam um só documento', async () => {
    const draft = await store(COMPLETE_DRAFT)

    await reopen(draft)
    fireEvent.click(button(SAVE_DOCUMENT))
    await save(SAVE_DOCUMENT)

    expect(statuses().filter((status) => status === 'Aberto')).toHaveLength(1)
  })

  it('[136 @CT-406] documento lançado direto não oferece Salvar rascunho', async () => {
    const launched = await store({ ...COMPLETE_DRAFT, asDraft: false })

    await reopen(launched)

    expect(screen.queryByRole('button', { name: SAVE_DRAFT })).toBeNull()
  })
})

/**
 * Comportamento esperado que a tela ainda não tem. Cada teste usa `it.fails`: quando o comportamento for
 * implementado, ele fica vermelho. Aí o `.fails` sai do teste e o `@pendente` sai do cenário.
 */
describe('rascunho: o que falta', () => {
  it.fails('[136 @CT-001] reabrir mostra a série, o desconto, o juro e a conta-débito salvos', async () => {
    await reopen(await store(COMPLETE_DRAFT))

    await waitFor(() => {
      expect(field('Série')).toHaveProperty('value', 'A1')
      expect(field('Descontos')).toHaveProperty('value', '10,00')
      expect(field('Juros / Multa')).toHaveProperty('value', '4,00')
      expect(field('Pagar da Conta')).toHaveProperty('value', 'account-1')
    })
  })

  it.fails('[136 @CT-002] salvar sem mudar nada envia tudo o que estava salvo', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    await save(SAVE_DRAFT)

    expect(lastSent()).toEqual(expect.objectContaining(COMPLETE_DRAFT))
  })

  it.fails('[136 @CT-003] salvar de novo mantém um só rascunho', async () => {
    await reopen(await store({ ...COMPLETE_DRAFT, dueDate: undefined }))
    type(DUE_DATE, '2026-12-30')
    await save(SAVE_DRAFT)

    expect(server().documents()).toHaveLength(1)
  })

  it.fails('[136 @CT-004] apagar a descrição mantém um só rascunho', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    type(DESCRIPTION, '')
    await save(SAVE_DRAFT)

    expect(server().documents()).toHaveLength(1)
  })

  it.fails('[136 @CT-006] salvar mantém a conta-débito encerrada', async () => {
    await reopen(await store({ ...COMPLETE_DRAFT, contaDebitoRef: 'closed-account' }))
    await save(SAVE_DRAFT)

    expect(lastSent()?.contaDebitoRef).toBe('closed-account')
  })

  it.fails('[136 @CT-201] concluir com correções não deixa rascunho sobrando', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    type(GROSS_VALUE, '150,00')
    await save(SAVE_DOCUMENT)

    expect(statuses()).toEqual(['Aberto'])
  })

  it.fails('[136 @CT-202] concluir mantém todos os campos', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    await save(SAVE_DOCUMENT)

    const { asDraft: _asDraft, ...fields } = COMPLETE_DRAFT
    expect(lastSent()).toEqual(expect.objectContaining(fields))
  })

  it.fails('[136 @CT-302] a recusa diz que a nota já foi lançada', async () => {
    await store({ ...COMPLETE_DRAFT, series: undefined, asDraft: false })
    await reopen(await store({ ...COMPLETE_DRAFT, series: undefined }))
    fireEvent.click(button(SAVE_DOCUMENT))

    expect((await screen.findByRole('alert')).textContent).toMatch(/já foi lançada/)
  })

  it.fails('[136 @CT-401] salvar um rascunho excluído por um colega é recusado', async () => {
    const draft = await store(COMPLETE_DRAFT)
    await reopen(draft)
    server().remove(draft)
    fireEvent.click(button(SAVE_DRAFT))

    expect((await screen.findByRole('alert')).textContent).toMatch(/exclu/)
  })

  it.fails('[136 @CT-407] abrir um rascunho que não existe mais avisa', async () => {
    openScreen('doc-removed')

    expect(await screen.findByRole('alert')).toBeTruthy()
  })
})
