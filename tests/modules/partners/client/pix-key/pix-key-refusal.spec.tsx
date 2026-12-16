import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ActCreatePage } from '#modules/partners/client/act-create/page/act-create.page.tsx'
import { ActDetailPage } from '#modules/partners/client/act-detail/page/act-detail.page.tsx'
import { ActEditPage } from '#modules/partners/client/act-edit/page/act-edit.page.tsx'
import { CollaboratorCreatePage } from '#modules/partners/client/collaborator-create/page/collaborator-create.page.tsx'
import { CollaboratorDetailPage } from '#modules/partners/client/collaborator-detail/page/collaborator-detail.page.tsx'
import { FinancierCreatePage } from '#modules/partners/client/financier-create/page/financier-create.page.tsx'
import { FinancierDetailPage } from '#modules/partners/client/financier-detail/page/financier-detail.page.tsx'
import { FinancierEditPage } from '#modules/partners/client/financier-edit/page/financier-edit.page.tsx'
import { SupplierCreatePage } from '#modules/partners/client/supplier-create/page/supplier-create.page.tsx'
import { SupplierDetailPage } from '#modules/partners/client/supplier-detail/page/supplier-detail.page.tsx'
import { SupplierEditPage } from '#modules/partners/client/supplier-edit/page/supplier-edit.page.tsx'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { err, ok } from '#shared/primitives/result.ts'

const repositories = vi.hoisted(() => {
  const repository = () => ({ getById: vi.fn(), create: vi.fn(), update: vi.fn(), categories: vi.fn() })
  return { act: repository(), collaborator: repository(), financier: repository(), supplier: repository() }
})

vi.mock('#modules/partners/client/data/repository/act.repository.instance.ts', () => ({
  actRepository: repositories.act,
}))
vi.mock('#modules/partners/client/data/repository/collaborator.repository.instance.ts', () => ({
  collaboratorRepository: repositories.collaborator,
}))
vi.mock('#modules/partners/client/data/repository/financier.repository.instance.ts', () => ({
  financierRepository: repositories.financier,
}))
vi.mock('#modules/partners/client/data/repository/supplier.repository.instance.ts', () => ({
  supplierRepository: repositories.supplier,
}))
vi.mock('@tanstack/react-router', () => ({
  getRouteApi: () => ({ useParams: () => ({ id: 'p1' }) }),
  useNavigate: () => vi.fn(),
  useRouter: () => ({ history: { back: vi.fn() } }),
  useSearch: () => ({}),
}))
vi.mock('#modules/auth/public-api/index.ts', () => ({
  safeRedirect: (_to: unknown, fallback: string) => fallback,
  useCurrentUser: () => ({
    user: {
      permissions: [
        'supplier:write',
        'supplier:edit-sensitive',
        'collaborator:write',
        'collaborator:edit-sensitive',
        'financier:write',
        'financier:edit-sensitive',
        'act:write',
      ],
    },
  }),
}))

const REFUSED = { keyType: 'email', key: 'financeiro@acme.dev', needsCorrection: false } as const
const REASON = ptBR['partners.pixKey.refusal.invalid-pix-key'] ?? 'sem texto'

const STORED = {
  supplier: {
    id: 'p1',
    name: 'Acme',
    email: 'c@acme.dev',
    document: '11222333000181',
    personType: 'PJ',
    corporateName: 'Acme LTDA',
    fantasyName: 'Acme Fantasia',
    serviceCategory: 'Limpeza',
    activation: 'active',
    contractCount: 0,
    bankAccount: null,
    pixKey: REFUSED,
    serviceRating: null,
    ratingComment: null,
  },
  financier: {
    id: 'p1',
    name: 'Fundo',
    corporateName: 'Fundo SA',
    legalRepresentative: 'Ana',
    cnpj: '11222333000181',
    telephone: '8532221111',
    activation: 'active',
    contractCount: 0,
    address: 'Rua A, 1',
    bankAccount: null,
    pixKey: REFUSED,
  },
  act: {
    id: 'p1',
    actNumber: '1/2026',
    name: 'Acordo',
    email: 'a@org.dev',
    cnpj: '11222333000181',
    corporateName: 'Org SA',
    fantasyName: 'Org',
    occupationArea: 'PARC',
    legalRepresentative: 'Ana',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    hasFinancialTransfer: true,
    active: true,
    contractCount: 0,
    bankAccount: null,
    pixKey: REFUSED,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  },
  collaborator: {
    id: 'p1',
    name: 'Ana',
    email: 'ana@org.dev',
    cpf: '11144477735',
    occupationArea: 'PARC',
    role: 'Analista',
    startOfContract: '2026-01-01',
    employmentRelationship: 'CLT',
    registration: 'complete',
    activation: 'active',
    contractCount: 0,
    territory: null,
    bankAccount: null,
    pixKey: REFUSED,
  },
} as const

type Partner = keyof typeof STORED

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
  }
  repositories.supplier.categories.mockResolvedValue(ok(['Limpeza']))
  for (const partner of Object.keys(STORED) as Partner[]) {
    repositories[partner].getById.mockResolvedValue(ok(STORED[partner]))
    repositories[partner].create.mockResolvedValue(err('invalid-pix-key'))
    repositories[partner].update.mockResolvedValue(err('invalid-pix-key'))
  }
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const open = (page: ReactNode): void => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={queryClient}>{page}</QueryClientProvider>)
}

const fieldById = (id: string): HTMLInputElement => {
  const element = document.getElementById(id)
  if (element === null) throw new Error(`campo ausente: ${id}`)
  return element as HTMLInputElement
}

const type = (id: string, value: string): void => {
  fireEvent.change(fieldById(id), { target: { value } })
}

const button = (name: string): Promise<HTMLElement> => screen.findByRole('button', { name })

const confirm = async (): Promise<void> => {
  fireEvent.click(await button('Confirmar'))
}

const expectRefusalOnField = async (): Promise<void> => {
  expect(await screen.findByText(REASON)).toBeTruthy()
}

const EDIT_PAGES: readonly Readonly<{ name: string; partner: Partner; page: ReactNode }>[] = [
  { name: 'fornecedor', partner: 'supplier', page: <SupplierEditPage /> },
  { name: 'financiador', partner: 'financier', page: <FinancierEditPage /> },
  { name: 'acordo', partner: 'act', page: <ActEditPage /> },
]

const DETAIL_PAGES: typeof EDIT_PAGES = [
  { name: 'fornecedor', partner: 'supplier', page: <SupplierDetailPage /> },
  { name: 'financiador', partner: 'financier', page: <FinancierDetailPage /> },
  { name: 'acordo', partner: 'act', page: <ActDetailPage /> },
  { name: 'colaborador', partner: 'collaborator', page: <CollaboratorDetailPage /> },
]

const changeNameAndSave = async (): Promise<void> => {
  const name = await screen.findAllByLabelText(/^Nome/)
  const field = name[0]
  if (field === undefined) throw new Error('campo do nome ausente')
  fireEvent.change(field, { target: { value: 'Nome alterado' } })
  fireEvent.click(await button('Salvar'))
}

describe('servidor recusa a chave Pix na edição', () => {
  for (const { name, partner, page } of EDIT_PAGES) {
    it(`[135 @CT-004] ${name}: marca o campo e mantém os dados preenchidos`, async () => {
      open(page)
      await changeNameAndSave()

      await expectRefusalOnField()
      expect(repositories[partner].update).toHaveBeenCalledOnce()
      expect(screen.getByDisplayValue('Nome alterado')).toBeTruthy()
    })
  }
})

describe('servidor recusa a chave Pix no detalhe', () => {
  for (const { name, partner, page } of DETAIL_PAGES) {
    it(`[135 @CT-004] ${name}: marca o campo e mantém os dados preenchidos`, async () => {
      open(page)
      fireEvent.click(await button('Editar'))
      await changeNameAndSave()
      await confirm()

      await expectRefusalOnField()
      expect(repositories[partner].update).toHaveBeenCalledOnce()
      expect(screen.getByDisplayValue('Nome alterado')).toBeTruthy()
    })
  }
})

const CREATE_PAGES: readonly Readonly<{
  name: string
  partner: Partner
  page: ReactNode
  nameId: string
  pixKeyId: string
  fields: Readonly<Record<string, string>>
}>[] = [
  {
    name: 'fornecedor',
    partner: 'supplier',
    page: <SupplierCreatePage />,
    nameId: 'sup-name',
    pixKeyId: 'sup-pix-key',
    fields: {
      'sup-name': 'Acme',
      'sup-email': 'c@acme.dev',
      'sup-document': '11222333000181',
      'sup-corp': 'Acme LTDA',
      'sup-fant': 'Acme Fantasia',
      'sup-cat': 'Limpeza',
      'sup-pix-type': REFUSED.keyType,
      'sup-pix-key': REFUSED.key,
    },
  },
  {
    name: 'financiador',
    partner: 'financier',
    page: <FinancierCreatePage />,
    nameId: 'fin-name',
    pixKeyId: 'fin-pix-key',
    fields: {
      'fin-name': 'Fundo',
      'fin-corp': 'Fundo SA',
      'fin-rep': 'Ana',
      'fin-cnpj': '11222333000181',
      'fin-tel': '8532221111',
      'fin-addr': 'Rua A, 1',
      'fin-pix-type': REFUSED.keyType,
      'fin-pix-key': REFUSED.key,
    },
  },
  {
    name: 'acordo',
    partner: 'act',
    page: <ActCreatePage />,
    nameId: 'act-name',
    pixKeyId: 'act-pix-key',
    fields: {
      'act-number': '1/2026',
      'act-name': 'Acordo',
      'act-area': 'PARC',
      'act-start': '2026-01-01',
      'act-end': '2026-12-31',
      'act-cnpj': '11222333000181',
      'act-corp': 'Org SA',
      'act-fantasy': 'Org',
      'act-rep': 'Ana',
      'act-email': 'a@org.dev',
      'act-pix-type': REFUSED.keyType,
      'act-pix-key': REFUSED.key,
    },
  },
  {
    name: 'colaborador',
    partner: 'collaborator',
    page: <CollaboratorCreatePage />,
    nameId: 'collab-name',
    pixKeyId: 'collab-pix-key',
    fields: {
      'collab-name': 'Ana',
      'collab-email': 'ana@org.dev',
      'collab-area': 'PARC',
      'collab-role': 'Analista',
      'collab-start': '2026-01-01',
      'collab-vinc': 'CLT',
      'collab-cpf': '11144477735',
      'collab-pix-type': REFUSED.keyType,
      'collab-pix-key': REFUSED.key,
    },
  },
]

describe('servidor recusa a chave Pix no cadastro novo', () => {
  for (const { name, partner, page, nameId, pixKeyId, fields } of CREATE_PAGES) {
    it(`[135 @CT-004] ${name}: marca o campo até a chave mudar e mantém os dados`, async () => {
      open(page)
      if (partner === 'supplier') await screen.findByRole('option', { name: 'Limpeza' })
      if (partner === 'act' && document.getElementById('act-pix-key') === null) {
        fireEvent.click(fieldById('act-transfer'))
      }
      for (const [id, value] of Object.entries(fields)) type(id, value)
      fireEvent.click(await button('Salvar'))
      await confirm()

      await expectRefusalOnField()
      expect(repositories[partner].create).toHaveBeenCalledOnce()
      expect(fieldById(nameId).value).toBe(fields[nameId])
      expect(fieldById(pixKeyId).value).toBe(REFUSED.key)

      type(pixKeyId, 'outra@acme.dev')
      await waitFor(() => {
        expect(screen.queryByText(REASON)).toBeNull()
      })
    })
  }
})
