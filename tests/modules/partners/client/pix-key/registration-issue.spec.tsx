import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ActDetailPage } from '#modules/partners/client/act-detail/page/act-detail.page.tsx'
import { ActEditPage } from '#modules/partners/client/act-edit/page/act-edit.page.tsx'
import { ActListPage } from '#modules/partners/client/act-list/page/act-list.page.tsx'
import { CollaboratorDetailPage } from '#modules/partners/client/collaborator-detail/page/collaborator-detail.page.tsx'
import { CollaboratorListPage } from '#modules/partners/client/collaborator-list/page/collaborator-list.page.tsx'
import { FinancierDetailPage } from '#modules/partners/client/financier-detail/page/financier-detail.page.tsx'
import { FinancierEditPage } from '#modules/partners/client/financier-edit/page/financier-edit.page.tsx'
import { FinancierListPage } from '#modules/partners/client/financier-list/page/financier-list.page.tsx'
import { SupplierDetailPage } from '#modules/partners/client/supplier-detail/page/supplier-detail.page.tsx'
import { SupplierEditPage } from '#modules/partners/client/supplier-edit/page/supplier-edit.page.tsx'
import { SupplierListPage } from '#modules/partners/client/supplier-list/page/supplier-list.page.tsx'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import type { StoredPixKey } from '#shared/payment/pix-key.ts'
import { ok } from '#shared/primitives/result.ts'

import { STORED_PARTNERS, STORED_PIX_KEY, type Partner } from './stored-partners.ts'

const { repositories, session } = vi.hoisted(() => {
  const repository = () => ({ getById: vi.fn(), list: vi.fn(), update: vi.fn(), categories: vi.fn() })
  const session: { permissions: readonly string[] } = { permissions: [] }
  return {
    repositories: {
      act: repository(),
      collaborator: repository(),
      financier: repository(),
      supplier: repository(),
    },
    session,
  }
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
  getRouteApi: () => ({
    useParams: () => ({ id: 'p1' }),
    useSearch: () => ({ page: 1, limit: 10, order: 'ASC' }),
  }),
  useNavigate: () => vi.fn(),
  useRouter: () => ({ history: { back: vi.fn() } }),
  useSearch: () => ({}),
}))
vi.mock('#modules/auth/public-api/index.ts', () => ({
  safeRedirect: (_to: unknown, fallback: string) => fallback,
  useCurrentUser: () => ({ user: { permissions: session.permissions } }),
}))

const WRITER = [
  'supplier:write',
  'supplier:edit-sensitive',
  'collaborator:write',
  'collaborator:edit-sensitive',
  'financier:write',
  'financier:edit-sensitive',
]

const LANDLINE: StoredPixKey = { keyType: 'phone', key: '8532221111', needsCorrection: true }
const WRONG_CPF: StoredPixKey = { keyType: 'cpf', key: '111.444.777-00', needsCorrection: false }
const FIX = 'Corrigir chave Pix'

const refusal = (code: string): string => ptBR[`partners.pixKey.refusal.${code}`] ?? `sem texto: ${code}`

const store = (
  partner: Partner,
  pixKey: StoredPixKey,
  extra: Readonly<Record<string, unknown>> = {},
): void => {
  repositories[partner].getById.mockResolvedValue(ok({ ...STORED_PARTNERS[partner], ...extra, pixKey }))
}

beforeEach(() => {
  session.permissions = WRITER
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
  }
  repositories.supplier.categories.mockResolvedValue(ok(['Limpeza']))
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

const open = (page: ReactNode): void => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={queryClient}>{page}</QueryClientProvider>)
}

const button = (name: string): Promise<HTMLElement> => screen.findByRole('button', { name })
const notice = (): Promise<HTMLElement> => screen.findByRole('region', { name: 'Pendência do cadastro' })
const queryNotice = (): HTMLElement | null => screen.queryByRole('region', { name: 'Pendência do cadastro' })
const pixKeyField = (): HTMLInputElement => screen.getByLabelText<HTMLInputElement>('Chave PIX')

const changeName = (): void => {
  const field = screen.getAllByLabelText(/^Nome/)[0]
  if (field === undefined) throw new Error('campo do nome ausente')
  fireEvent.change(field, { target: { value: 'Nome alterado' } })
}

type Screen = Readonly<{ name: string; partner: Partner; page: ReactNode }>

const LIST_PAGES: readonly Screen[] = [
  { name: 'fornecedor', partner: 'supplier', page: <SupplierListPage /> },
  { name: 'financiador', partner: 'financier', page: <FinancierListPage /> },
  { name: 'acordo', partner: 'act', page: <ActListPage /> },
  { name: 'colaborador', partner: 'collaborator', page: <CollaboratorListPage /> },
]

const DETAIL_PAGES: readonly Screen[] = [
  { name: 'fornecedor', partner: 'supplier', page: <SupplierDetailPage /> },
  { name: 'financiador', partner: 'financier', page: <FinancierDetailPage /> },
  { name: 'acordo', partner: 'act', page: <ActDetailPage /> },
  { name: 'colaborador', partner: 'collaborator', page: <CollaboratorDetailPage /> },
]

const EDIT_PAGES: readonly Screen[] = [
  { name: 'fornecedor', partner: 'supplier', page: <SupplierEditPage /> },
  { name: 'financiador', partner: 'financier', page: <FinancierEditPage /> },
  { name: 'acordo', partner: 'act', page: <ActEditPage /> },
]

describe('pendência na grade', () => {
  for (const { name, partner, page } of LIST_PAGES) {
    it(`[135 @CT-101] ${name}: só a linha com pendência mostra o selo`, async () => {
      const row = (id: string, pixKeyNeedsCorrection: boolean) => ({
        ...STORED_PARTNERS[partner],
        id,
        pixKeyNeedsCorrection,
      })
      repositories[partner].list.mockResolvedValue(
        ok({ items: [row('p1', true), row('p2', false)], meta: { page: 1, limit: 10, total: 2 } }),
      )
      open(page)

      expect(await screen.findAllByText(FIX)).toHaveLength(1)
    })
  }
})

describe('pendência no detalhe', () => {
  for (const { name, partner, page } of DETAIL_PAGES) {
    it(`[135 @CT-102] ${name}: explica o que está errado e leva ao campo`, async () => {
      store(partner, LANDLINE)
      open(page)
      const warning = within(await notice())

      expect(warning.getByText(refusal('invalid-pix-key'))).toBeTruthy()
      expect(pixKeyField().disabled).toBe(true)
      fireEvent.click(warning.getByRole('button', { name: FIX }))
      expect(pixKeyField().disabled).toBe(false)
      expect(document.activeElement).toBe(pixKeyField())
    })

    it(`[135 @CT-103] ${name}: pendência obrigatória impede salvar`, async () => {
      store(partner, LANDLINE)
      open(page)
      fireEvent.click(await button('Editar'))
      changeName()
      fireEvent.click(await button('Salvar'))

      expect(screen.getAllByText(refusal('invalid-pix-key'))).toHaveLength(2)
      expect(repositories[partner].update).not.toHaveBeenCalled()
    })

    it(`[135 @CT-104] ${name}: pendência recomendada deixa salvar e continua visível`, async () => {
      store(partner, WRONG_CPF)
      repositories[partner].update.mockResolvedValue(ok(STORED_PARTNERS[partner]))
      open(page)
      fireEvent.click(await button('Editar'))
      changeName()
      fireEvent.click(await button('Salvar'))
      fireEvent.click(await button('Confirmar'))

      await button('Editar')
      expect(repositories[partner].update).toHaveBeenCalledOnce()
      expect(within(await notice()).getByText(refusal('invalid-cpf'))).toBeTruthy()
    })

    it(`[135 @CT-105] ${name}: a pendência some depois da correção`, async () => {
      store(partner, LANDLINE)
      repositories[partner].update.mockImplementation(() => {
        store(partner, STORED_PIX_KEY)
        return Promise.resolve(ok(STORED_PARTNERS[partner]))
      })
      open(page)
      fireEvent.click(within(await notice()).getByRole('button', { name: FIX }))
      fireEvent.change(screen.getByLabelText(/^Tipo d[ea] chave/i), { target: { value: 'email' } })
      fireEvent.change(pixKeyField(), { target: { value: STORED_PIX_KEY.key } })
      fireEvent.click(await button('Salvar'))
      fireEvent.click(await button('Confirmar'))

      await waitFor(() => {
        expect(queryNotice()).toBeNull()
      })
      expect(repositories[partner].update).toHaveBeenCalledOnce()
    })

    it(`[135 @CT-106] ${name}: quem só consulta vê o aviso sem a ação`, async () => {
      session.permissions = []
      store(partner, LANDLINE)
      open(page)
      const warning = within(await notice())

      expect(warning.getByText(refusal('invalid-pix-key'))).toBeTruthy()
      expect(warning.queryByRole('button')).toBeNull()
    })
  }

  it('cadastro sem pendência não mostra aviso', async () => {
    store('supplier', STORED_PIX_KEY)
    open(<SupplierDetailPage />)
    await button('Editar')

    expect(queryNotice()).toBeNull()
  })

  it('acordo sem repasse não mostra aviso, porque não usa a chave', async () => {
    store('act', LANDLINE, { hasFinancialTransfer: false })
    open(<ActDetailPage />)
    await button('Editar')

    expect(queryNotice()).toBeNull()
  })
})

describe('pendência na edição', () => {
  for (const { name, partner, page } of EDIT_PAGES) {
    it(`[135 @CT-102] ${name}: explica o que está errado e leva ao campo`, async () => {
      store(partner, LANDLINE)
      open(page)
      const warning = within(await notice())

      expect(warning.getByText(refusal('invalid-pix-key'))).toBeTruthy()
      fireEvent.click(warning.getByRole('button', { name: FIX }))
      expect(document.activeElement).toBe(pixKeyField())
    })
  }
})
