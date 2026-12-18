/* eslint-disable no-secrets/no-secrets -- nota sintética, com CNPJ fictício */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { focusManager } from '@tanstack/react-query'

import type {
  DocumentIdentity,
  DraftWriteInput,
} from '#modules/financial/client/data/model/document-write.model.ts'
import type { CreateDocumentInput } from '#modules/financial/client/data/model/document.model.ts'
import { ok } from '#shared/primitives/result.ts'

import {
  CLOSED_ACCOUNT,
  COMPLETE_DRAFT,
  COMPLETE_FORM,
  createFakeServer,
  openScreen,
  waitForDocument,
  type FakeServer,
} from './draft-fixture.tsx'

const backend = vi.hoisted(() => ({ current: null as unknown }))
const navigate = vi.hoisted(() => vi.fn())
const contracts = vi.hoisted(() => ({ items: [] as unknown[] }))

const server = (): FakeServer => backend.current as FakeServer

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({
    children,
    to,
    search,
    target,
  }: {
    children: string
    to: string
    search?: { id?: string }
    target?: string
  }) => (
    <a href={search?.id === undefined ? to : `${to}?id=${search.id}`} target={target}>
      {children}
    </a>
  ),
}))

vi.mock('#modules/financial/client/data/repository/financial.repository.instance.ts', () => ({
  financialRepository: {
    create: (input: CreateDocumentInput) => server().create(input),
    updateDraft: (input: DraftWriteInput) => server().updateDraft(input),
    submitDraft: (input: DraftWriteInput) => server().submitDraft(input),
    getById: (id: string) => server().getById(id),
    findDuplicate: (identity: DocumentIdentity) => server().findDuplicate(identity),
  },
}))

const account = (id: string, alias: string, status: string): object => ({
  id,
  alias,
  bankName: 'Bradesco',
  accountNumber: '1',
  accountDv: '2',
  status,
})

vi.mock('#modules/financial/client/data/repository/reconciliation.repository.instance.ts', () => ({
  reconciliationRepository: {
    listAccounts: () =>
      Promise.resolve(
        ok([account('account-1', 'Principal', 'Active'), account('account-closed', 'Antiga', 'Closed')]),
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
  listContractsFn: () => Promise.resolve({ ok: true, data: { items: contracts.items } }),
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
  contracts.items = []
})

afterEach(() => {
  cleanup()
  navigate.mockReset()
})

const SAVE_DRAFT = /^Salvar rascunho/
const SAVE_DOCUMENT = /^Salvar Documento/

const DESCRIPTION = '#fin-desc'
const DUE_DATE = '#fin-venc'
const GROSS_VALUE = '#fin-bruto'

const NUMBER = COMPLETE_DRAFT.documentNumber ?? ''

const store = async (input: CreateDocumentInput): Promise<string> => {
  const stored = await server().create(input)
  if (!stored.ok) throw new Error(`preparo do teste: ${stored.error.kind}`)
  return stored.value.id
}

const reopen = async (id: string): Promise<void> => {
  openScreen(id)
  await waitForDocument(NUMBER)
}

const button = (name: RegExp): HTMLElement => screen.getByRole('button', { name })

const inputAt = (selector: string): HTMLInputElement => {
  const input = document.querySelector<HTMLInputElement>(selector)
  if (input === null) throw new Error(`campo ausente: ${selector}`)
  return input
}

const type = (selector: string, value: string): void => {
  fireEvent.change(inputAt(selector), { target: { value } })
}

const save = async (name: RegExp): Promise<void> => {
  fireEvent.click(button(name))
  await waitFor(() => {
    expect(navigate).toHaveBeenCalledWith({ to: '/financeiro/contas-a-pagar' })
  })
}

const refusalOf = async (name: RegExp): Promise<HTMLElement> => {
  fireEvent.click(button(name))
  return screen.findByRole('alert')
}

const statuses = (): readonly string[] =>
  server()
    .documents()
    .map(({ status }) => status)

const writesOfScreen = (): ReturnType<FakeServer['writes']> =>
  server()
    .writes()
    .filter(({ route }) => !route.startsWith('create'))

describe('reabrir um rascunho', () => {
  it('[136 @CT-001] mostra o que foi salvo', async () => {
    await reopen(await store(COMPLETE_DRAFT))

    await waitFor(() => {
      expect(screen.getByLabelText('Pagar da Conta')).toHaveProperty('value', 'account-1')
      expect(screen.getByLabelText('Aprovador')).toHaveProperty('value', 'approver-1')
    })
    expect(screen.getByLabelText('Série')).toHaveProperty('value', 'A1')
    expect(screen.getByLabelText('Descontos')).toHaveProperty('value', '10,00')
    expect(screen.getByLabelText('Juros / Multa')).toHaveProperty('value', '4,00')
    expect(inputAt(DESCRIPTION).value).toBe('Consultoria de novembro')
  })

  it('[136 @CT-006] a conta-débito encerrada aparece identificada', async () => {
    await reopen(await store({ ...COMPLETE_DRAFT, contaDebitoRef: CLOSED_ACCOUNT }))

    const option = await screen.findByRole('option', { name: /Antiga.*encerrada/ })
    expect(option).toHaveProperty('selected', true)
  })

  it('a conta encerrada só é oferecida a quem já a tinha', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    await screen.findByRole('option', { name: /Principal/ })

    expect(screen.queryByRole('option', { name: /Antiga/ })).toBeNull()
  })

  it('[136 @CT-407] rascunho que não existe mais avisa e leva à lista', async () => {
    openScreen('doc-removed')

    expect((await screen.findByRole('alert')).textContent).toMatch(/não existe mais/)
    expect(screen.queryByRole('button', { name: SAVE_DRAFT })).toBeNull()
    expect(document.querySelector(DESCRIPTION)).toBeNull()
    fireEvent.click(button(/Voltar à lista/))
    expect(navigate).toHaveBeenCalledWith({ to: '/financeiro/contas-a-pagar' })
  })

  it('[136 @CT-406] documento lançado direto não oferece Salvar rascunho', async () => {
    await reopen(await store({ ...COMPLETE_DRAFT, asDraft: false }))

    expect(screen.queryByRole('button', { name: SAVE_DRAFT })).toBeNull()
  })
})

describe('salvar de novo', () => {
  it('[136 @CT-002] sem mudar nada, nada se perde', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    await save(SAVE_DRAFT)

    expect(writesOfScreen()).toEqual([
      { route: 'update', form: expect.objectContaining(COMPLETE_FORM) as object },
    ])
    expect(server().documents()).toHaveLength(1)
  })

  it('[136 @CT-007] o contrato do fornecedor não troca a categorização salva', async () => {
    contracts.items = [
      {
        id: 'contract-1',
        sequentialNumber: '0001/2026',
        classification: 'Contract',
        supplierId: 'supplier-1',
        programId: 'program-of-contract',
        budgetPlanId: '00000000-0000-4000-8000-000000000099',
        costCenterRef: 'cost-center-of-contract',
        categoryRef: 'category-of-contract',
        subcategoryRef: 'subcategory-of-contract',
      },
    ]
    await reopen(await store(COMPLETE_DRAFT))
    await screen.findByText(/0001\/2026/)
    await save(SAVE_DRAFT)

    expect(server().documents()[0]).toEqual(expect.objectContaining(COMPLETE_FORM))
  })

  it('[136 @CT-003] atualiza o mesmo rascunho', async () => {
    const draft = await store({ ...COMPLETE_DRAFT, dueDate: undefined })
    await reopen(draft)
    type(DUE_DATE, '2026-12-30')
    await save(SAVE_DRAFT)

    expect(server().documents()).toHaveLength(1)
    expect(server().documents()[0]).toMatchObject({ id: draft, status: 'Rascunho', dueDate: '2026-12-30' })
  })

  it('[136 @CT-004] apagar a descrição deixa o mesmo rascunho sem ela', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    type(DESCRIPTION, '')
    await save(SAVE_DRAFT)

    expect(server().documents()).toHaveLength(1)
    expect(server().documents()[0]?.description).toBeNull()
  })

  it('[136 @CT-005] nota já lançada não impede', async () => {
    await store({ ...COMPLETE_DRAFT, asDraft: false })
    await reopen(await store(COMPLETE_DRAFT))
    await save(SAVE_DRAFT)

    expect(screen.queryByRole('alert')).toBeNull()
    expect(statuses()).toEqual(['Aberto', 'Rascunho'])
  })

  it('[136 @CT-006] conta-débito encerrada não impede, e continua no rascunho', async () => {
    await reopen(await store({ ...COMPLETE_DRAFT, contaDebitoRef: CLOSED_ACCOUNT }))
    await save(SAVE_DRAFT)

    expect(server().documents()[0]?.contaDebitoRef).toBe(CLOSED_ACCOUNT)
  })
})

describe('concluir', () => {
  it('[136 @CT-201] com correções, o mesmo documento fica Aberto', async () => {
    const draft = await store(COMPLETE_DRAFT)
    await reopen(draft)
    type(GROSS_VALUE, '150,00')
    await save(SAVE_DOCUMENT)

    expect(server().documents()).toHaveLength(1)
    expect(server().documents()[0]).toMatchObject({ id: draft, status: 'Aberto', grossValueCents: '15000' })
  })

  it('[136 @CT-202] nenhum campo se perde', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    await save(SAVE_DOCUMENT)

    expect(writesOfScreen().map(({ route }) => route)).toEqual(['submit'])
    expect(server().documents()[0]).toEqual(expect.objectContaining(COMPLETE_FORM))
  })

  it('[136 @CT-203] sem conta-débito', async () => {
    await reopen(await store({ ...COMPLETE_DRAFT, contaDebitoRef: undefined }))
    await save(SAVE_DOCUMENT)

    expect(statuses()).toEqual(['Aberto'])
  })

  it('[136 @CT-301] o rascunho de um colega não impede', async () => {
    const mine = await store(COMPLETE_DRAFT)
    await store(COMPLETE_DRAFT)
    await reopen(mine)
    await save(SAVE_DOCUMENT)

    expect(statuses()).toEqual(['Aberto', 'Rascunho'])
  })

  it('[136 @CT-402] sem vencimento, o documento não é enviado', async () => {
    await reopen(await store({ ...COMPLETE_DRAFT, dueDate: undefined }))

    expect(button(SAVE_DOCUMENT)).toHaveProperty('disabled', true)
    expect(screen.getByText('Data de vencimento informada')).toBeTruthy()
  })

  it('[136 @CT-405] dois cliques enviam uma vez só', async () => {
    await reopen(await store(COMPLETE_DRAFT))
    fireEvent.click(button(SAVE_DOCUMENT))
    await save(SAVE_DOCUMENT)

    expect(writesOfScreen()).toHaveLength(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('recusa por nota já lançada', () => {
  it('[136 @CT-302] diz que já foi lançada e dá acesso ao documento, sem perder o que foi digitado', async () => {
    const existing = await store({ ...COMPLETE_DRAFT, asDraft: false })
    await reopen(await store(COMPLETE_DRAFT))
    type(DESCRIPTION, 'Texto novo')

    const refusal = await refusalOf(SAVE_DOCUMENT)

    expect(refusal.textContent).toMatch(/já foi lançada/)
    const link = screen.getByRole('link', { name: /Abrir documento/ })
    expect(link.getAttribute('href')).toBe(`/financeiro/contas-a-pagar/lancar?id=${existing}`)
    expect(link.getAttribute('target')).toBe('_blank')
    expect(inputAt(DESCRIPTION).value).toBe('Texto novo')
    expect(navigate).not.toHaveBeenCalled()
  })

  it('[136 @CT-303] zeros à esquerda não diferenciam a nota', async () => {
    await store({ ...COMPLETE_DRAFT, series: '1', asDraft: false })
    openScreen(await store({ ...COMPLETE_DRAFT, documentNumber: '001234', series: '001' }))
    await waitForDocument('001234')

    expect((await refusalOf(SAVE_DOCUMENT)).textContent).toMatch(/já foi lançada/)
    expect(statuses()).toEqual(['Aberto', 'Rascunho'])
  })
})

describe('recusa por conta-débito', () => {
  it('[136 @CT-403] concluir diz que a conta foi encerrada', async () => {
    await reopen(await store({ ...COMPLETE_DRAFT, contaDebitoRef: CLOSED_ACCOUNT }))

    expect((await refusalOf(SAVE_DOCUMENT)).textContent).toMatch(/conta-débito foi encerrada/)
    expect(statuses()).toEqual(['Rascunho'])
  })
})

const COLLEAGUE = [
  {
    did: 'alterou',
    act: (id: string) => {
      server().colleagueEdits(id, { description: 'Texto do colega' })
    },
    message: /Outra pessoa alterou/,
  },
  {
    did: 'concluiu',
    act: (id: string) => {
      server().colleagueSubmits(id)
    },
    message: /já foi concluído/,
  },
  {
    did: 'excluiu',
    act: (id: string) => {
      server().colleagueDeletes(id)
    },
    message: /foi excluído/,
  },
] as const

for (const [action, name] of [
  ['salvar', SAVE_DRAFT],
  ['concluir', SAVE_DOCUMENT],
] as const) {
  for (const { did, act: colleagueActs, message } of COLLEAGUE) {
    it(`[136 @CT-401] ${action} depois que um colega ${did} é recusado, e o digitado continua na tela`, async () => {
      const draft = await store(COMPLETE_DRAFT)
      await reopen(draft)
      type(DESCRIPTION, 'Texto novo')
      colleagueActs(draft)
      const afterColleague = server().documents()

      expect((await refusalOf(name)).textContent).toMatch(message)
      expect(server().documents()).toEqual(afterColleague)
      expect(inputAt(DESCRIPTION).value).toBe('Texto novo')
      expect(navigate).not.toHaveBeenCalled()
    })
  }
}

describe('depois da recusa', () => {
  it('[136 @CT-408] carregar a versão atual mostra o que o colega fez e permite salvar', async () => {
    const draft = await store(COMPLETE_DRAFT)
    await reopen(draft)
    type(DESCRIPTION, 'Texto novo')
    server().colleagueEdits(draft, { description: 'Texto do colega' })
    await refusalOf(SAVE_DRAFT)

    fireEvent.click(button(/Carregar versão atual/))

    await screen.findByDisplayValue('Texto do colega')
    expect(screen.queryByRole('alert')).toBeNull()
    await save(SAVE_DRAFT)
    expect(server().documents()[0]).toMatchObject({ description: 'Texto do colega', version: 2 })
  })

  it('rascunho concluído por um colega dá acesso ao documento', async () => {
    const draft = await store(COMPLETE_DRAFT)
    await reopen(draft)
    server().colleagueSubmits(draft)
    await refusalOf(SAVE_DRAFT)

    const link = screen.getByRole('link', { name: /Abrir documento/ })
    expect(link.getAttribute('href')).toBe(`/financeiro/contas-a-pagar/lancar?id=${draft}`)
  })

  it('rascunho excluído por um colega leva à lista', async () => {
    const draft = await store(COMPLETE_DRAFT)
    await reopen(draft)
    server().colleagueDeletes(draft)
    await refusalOf(SAVE_DRAFT)

    fireEvent.click(button(/Voltar à lista/))
    expect(navigate).toHaveBeenCalledWith({ to: '/financeiro/contas-a-pagar' })
  })

  it('[136 @CT-409] voltar à aba não troca em silêncio a versão aberta', async () => {
    const draft = await store(COMPLETE_DRAFT)
    await reopen(draft)
    server().colleagueEdits(draft, { description: 'Texto do colega' })
    await act(async () => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
      await Promise.resolve()
    })
    focusManager.setFocused(undefined)

    expect((await refusalOf(SAVE_DRAFT)).textContent).toMatch(/Outra pessoa alterou/)
  })
})

const NOTE_FILE = new File(
  [
    `<Nfse><InfNfse><Numero>${NUMBER}</Numero><CodigoVerificacao>XYZ9</CodigoVerificacao>`,
    '<Valores><ValorServicos>100.00</ValorServicos></Valores>',
    '<PrestadorServico><RazaoSocial>Acme</RazaoSocial><Cnpj>11222333000181</Cnpj></PrestadorServico>',
    '</InfNfse></Nfse>',
  ],
  'nota.xml',
  { type: 'text/xml' },
)

const chooseFile = (): void => {
  fireEvent.change(inputAt('input[type="file"]'), { target: { files: [NOTE_FILE] } })
}

const sendFile = async (): Promise<void> => {
  openScreen()
  chooseFile()
  await waitForDocument(NUMBER)
}

/** Dá tempo de a conferência terminar quando o esperado é não haver aviso. */
const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
  })
}

describe('enviar o arquivo da nota', () => {
  const launched = { ...COMPLETE_DRAFT, series: undefined, asDraft: false }

  it('[136 @CT-101] avisa que a nota já foi lançada e deixa salvar o rascunho', async () => {
    const existing = await store(launched)
    await sendFile()

    expect((await screen.findByText(/já foi lançada/)).closest('[role="status"]')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Abrir documento/ }).getAttribute('href')).toBe(
      `/financeiro/contas-a-pagar/lancar?id=${existing}`,
    )
    expect(server().documents()).toHaveLength(1)

    await save(SAVE_DRAFT)
    expect(statuses()).toEqual(['Aberto', 'Rascunho'])
    expect(server().writes().at(-1)?.route).toBe('create-with-file')
  })

  it('[136 @CT-102] não avisa quando a nota só tem rascunho', async () => {
    await store({ ...launched, asDraft: true })
    await sendFile()
    await settle()

    expect(screen.queryByText(/já foi lançada/)).toBeNull()
  })

  it('[136 @CT-104] em rascunho reaberto, preenche os campos e avisa que o arquivo não fica anexado', async () => {
    openScreen(await store({ ...COMPLETE_DRAFT, documentNumber: '99' }))
    await waitForDocument('99')
    expect(screen.queryByText(/não fica anexado/)).toBeNull()
    chooseFile()
    await waitForDocument(NUMBER)

    expect(screen.getByText(/não fica anexado/).closest('[role="status"]')).toBeTruthy()
  })

  it('[136 @CT-103] não avisa quando não há como conferir', async () => {
    await store(launched)
    server().breakDuplicateCheck()
    await sendFile()
    await settle()

    expect(screen.queryByText(/já foi lançada/)).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
