import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { UserDetail } from '#modules/users/client/data/model/user.model.ts'
import { MyAccountPage } from '#modules/users/client/my-account/page/my-account.page.tsx'
import { UsersCreatePage } from '#modules/users/client/users-create/page/users-create.page.tsx'
import { UsersDetailPage } from '#modules/users/client/users-detail/page/users-detail.page.tsx'
import type { TelephoneError } from '#shared/contact/telephone.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { err, ok } from '#shared/primitives/result.ts'

const repository = vi.hoisted(() => ({
  create: vi.fn(),
  getById: vi.fn(),
  update: vi.fn(),
  getMe: vi.fn(),
  updateMe: vi.fn(),
}))
const session = vi.hoisted(() => ({ permissions: [] as string[] }))

vi.mock('#modules/users/client/data/repository/users.repository.instance.ts', () => ({
  usersRepository: repository,
}))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useRouter: () => ({ history: { back: vi.fn() } }),
}))
vi.mock('#modules/auth/public-api/index.ts', () => ({
  useCurrentUser: () => ({ user: session }),
  logoutUseCase: vi.fn(),
  passwordPolicyQueryOptions: { queryKey: ['policy'], queryFn: () => null },
}))

const text = (key: string): string => {
  const value = ptBR[key]
  if (value === undefined) throw new Error(`texto ausente: ${key}`)
  return value
}
const reasonText = (reason: TelephoneError): string => text(`users.telephone.refusal.${reason}`)

const STORED: UserDetail = {
  id: 'u1',
  name: 'Ana Lima',
  email: 'ana@org.dev',
  cpf: '11144477735',
  telephone: '85999999999',
  imageUrl: null,
  active: true,
  massApprovalPermission: false,
}

const storeTelephone = (telephone: string): void => {
  repository.getById.mockResolvedValue(ok({ ...STORED, telephone }))
  repository.getMe.mockResolvedValue(ok({ ...STORED, telephone }))
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
  }
  session.permissions = ['user:create', 'user:update']
  storeTelephone(STORED.telephone)
  repository.create.mockResolvedValue(ok({ id: 'u2' }))
  repository.update.mockResolvedValue(ok(STORED))
  repository.updateMe.mockResolvedValue(ok(STORED))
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

const clickButton = async (name: string): Promise<void> => {
  const buttons = await screen.findAllByRole('button', { name })
  const last = buttons.at(-1)
  if (last === undefined) throw new Error(`botão ausente: ${name}`)
  fireEvent.click(last)
}

type Screen = Readonly<{
  name: string
  telephoneId: string
  nameId: string
  start: () => Promise<void>
  save: () => Promise<void>
  saved: ReturnType<typeof vi.fn>
}>

const DETAIL: Screen = {
  name: 'detalhe',
  telephoneId: 'ud-telephone',
  nameId: 'ud-name',
  start: async () => {
    open(<UsersDetailPage userId="u1" />)
    await clickButton('Editar')
  },
  save: () => clickButton('Salvar'),
  saved: repository.update,
}

const ACCOUNT: Screen = {
  name: 'Minha Conta',
  telephoneId: 'me-telephone',
  nameId: 'me-name',
  start: async () => {
    open(<MyAccountPage />)
    await clickButton('Editar')
  },
  save: async () => {
    const dialog = fieldById('me-telephone').closest('dialog')
    const save = Array.from(dialog?.querySelectorAll('button') ?? []).find((b) => b.textContent === 'Salvar')
    if (save === undefined) throw new Error('botão Salvar ausente')
    fireEvent.click(save)
    await Promise.resolve()
  },
  saved: repository.updateMe,
}

const CREATE: Screen = {
  name: 'cadastro',
  telephoneId: 'user-telephone',
  nameId: 'user-name',
  start: async () => {
    open(<UsersCreatePage />)
    type('user-name', STORED.name)
    type('user-cpf', STORED.cpf)
    type('user-email', STORED.email)
    type('user-telephone', STORED.telephone)
    await Promise.resolve()
  },
  save: async () => {
    await clickButton('Adicionar')
    if (document.querySelector('dialog[open]') !== null) await clickButton('Adicionar')
  },
  saved: repository.create,
}

const SCREENS = [CREATE, DETAIL, ACCOUNT]
const EDIT_SCREENS = [DETAIL, ACCOUNT]

const ACCEPTED = [
  { informed: '(85) 99999-9999', stored: '85999999999' },
  { informed: '(85) 3222-1111', stored: '8532221111' },
  { informed: '+55 (85) 99999-9999', stored: '85999999999' },
]

const REFUSED: readonly Readonly<{ informed: string; reason: TelephoneError }>[] = [
  { informed: '()', reason: 'telephone-empty' },
  { informed: '+1 415 555 0100', reason: 'telephone-unsupported-country-code' },
  { informed: '85 9999', reason: 'telephone-invalid-length' },
  { informed: '(20) 99999-9999', reason: 'telephone-unknown-area-code' },
  { informed: '(85) 69999-9999', reason: 'telephone-invalid-mobile' },
  { informed: '(85) 8222-1111', reason: 'telephone-invalid-landline' },
]

for (const target of SCREENS) {
  describe(`telefone do usuário: ${target.name}`, () => {
    for (const { informed, stored } of ACCEPTED) {
      it(`[135 @CT-201] ${informed} é salvo como ${stored}`, async () => {
        await target.start()
        type(target.telephoneId, informed)
        await target.save()

        await waitFor(() => {
          expect(target.saved).toHaveBeenCalledOnce()
        })
        expect(target.saved.mock.calls[0]?.[0]).toMatchObject({ telephone: stored })
      })
    }

    for (const { informed, reason } of REFUSED) {
      it(`[135 @CT-202] ${informed} mostra ${reason}`, async () => {
        await target.start()
        type(target.telephoneId, informed)
        await target.save()

        expect(await screen.findByText(reasonText(reason))).toBeTruthy()
        expect(target.saved).not.toHaveBeenCalled()
      })
    }

    for (const [scenario, shown] of [
      ['[135 @CT-205]', '(55) 99612-34567'],
      ['[135 @CT-210]', '(55) 85999-88776'],
    ] as const) {
      it(`${scenario} ${shown} continua no campo e não é salvo`, async () => {
        await target.start()
        type(target.telephoneId, shown)
        await target.save()

        expect(await screen.findByText(reasonText('telephone-invalid-length'))).toBeTruthy()
        expect(fieldById(target.telephoneId).value).toBe(shown)
        expect(target.saved).not.toHaveBeenCalled()
      })
    }

    it('[135 @CT-207] recusa do servidor fica no campo até o número mudar', async () => {
      target.saved.mockResolvedValue(err('telephone-unknown-area-code'))
      await target.start()
      type(target.nameId, 'Nome alterado')
      await target.save()

      const reason = reasonText('telephone-unknown-area-code')
      expect(await screen.findByText(reason)).toBeTruthy()
      expect(fieldById(target.nameId).value).toBe('Nome alterado')

      type(target.telephoneId, '(85) 98888-8888')
      expect(screen.queryByText(reason)).toBeNull()
    })
  })
}

for (const target of EDIT_SCREENS) {
  it(`[135 @CT-206] ${target.name}: telefone gravado fora da regra impede salvar e mostra o motivo`, async () => {
    storeTelephone('20999999999')
    await target.start()
    type(target.nameId, 'Nome alterado')
    await target.save()

    expect(await screen.findAllByText(reasonText('telephone-unknown-area-code'))).toHaveLength(2)
    expect(fieldById(target.telephoneId).getAttribute('aria-invalid')).toBe('true')
    expect(target.saved).not.toHaveBeenCalled()
  })
}

describe('telefone antigo fora da regra', () => {
  const PAGES = [
    { name: 'detalhe', page: <UsersDetailPage userId="u1" />, telephoneId: 'ud-telephone' },
    { name: 'Minha Conta', page: <MyAccountPage />, telephoneId: 'me-telephone' },
  ]
  const notice = (): HTMLElement | null =>
    screen.queryByRole('region', { name: text('users.telephone.issue.label') })

  for (const { name, page, telephoneId } of PAGES) {
    it(`[135 @CT-203] ${name}: avisa o motivo e leva ao campo`, async () => {
      storeTelephone('8582221111')
      open(page)

      expect(await screen.findByText(reasonText('telephone-invalid-landline'))).toBeTruthy()
      expect(notice()).not.toBeNull()

      await clickButton(text('users.telephone.issue.fix'))
      expect(document.activeElement).toBe(fieldById(telephoneId))
      expect(fieldById(telephoneId).disabled).toBe(false)
    })

    it(`[135 @CT-208] ${name}: sem telefone gravado não há aviso`, async () => {
      storeTelephone('')
      open(page)

      await screen.findAllByText(STORED.email)
      expect(notice()).toBeNull()
    })
  }

  it('[135 @CT-203] quem só consulta vê o aviso sem o botão', async () => {
    session.permissions = ['user:read']
    storeTelephone('8582221111')
    open(<UsersDetailPage userId="u1" />)

    expect(await screen.findByText(reasonText('telephone-invalid-landline'))).toBeTruthy()
    expect(screen.queryByRole('button', { name: text('users.telephone.issue.fix') })).toBeNull()
  })
})
