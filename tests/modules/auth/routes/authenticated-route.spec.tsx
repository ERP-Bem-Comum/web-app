import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'

const session = vi.hoisted(() => vi.fn())
const invalidate = vi.hoisted(() => vi.fn(() => Promise.resolve()))

vi.mock('#modules/auth/public-api/index.ts', () => ({ getCurrentSessionFn: session }))
vi.mock('#modules/shell/public-api/index.ts', () => ({
  RootPage: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('@tanstack/react-router', async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ invalidate }),
}))

import { isRedirect } from '@tanstack/react-router'

import { Route } from '../../../../src/routes/_authenticated/route.tsx'

afterEach(() => {
  cleanup()
  session.mockReset()
  invalidate.mockClear()
})

const open = async (): Promise<unknown> => {
  const guard = Route.options.beforeLoad as unknown as (ctx: object) => Promise<unknown>
  try {
    return await guard({ location: { href: '/financeiro/contas-a-pagar' } })
  } catch (thrown) {
    return thrown
  }
}

describe('abrir uma página protegida', () => {
  it('conectado, entrega o usuário à página', async () => {
    const user = { userId: 'user-1', permissions: [] }
    session.mockResolvedValue({ status: 'signed-in', user })
    expect(await open()).toEqual({ user })
  })

  it('[137 @CT-002] desconectado, vai para o login e guarda o destino', async () => {
    session.mockResolvedValue({ status: 'signed-out' })
    const thrown = await open()
    expect(isRedirect(thrown)).toBe(true)
    expect(thrown).toMatchObject({
      options: { to: '/login', search: { redirect: '/financeiro/contas-a-pagar' } },
    })
  })

  it('[137 @CT-003] com o servidor indisponível, não vai para o login', async () => {
    session.mockResolvedValue({ status: 'unavailable' })
    const thrown = await open()
    expect(isRedirect(thrown)).toBe(false)
    expect(thrown).toBeInstanceOf(Error)
  })

  it('[137 @CT-003] a página de falha deixa tentar de novo', () => {
    const Failure = Route.options.errorComponent as unknown as (
      props: Readonly<{ error: Error; reset: () => void }>,
    ) => ReactNode
    const reset = vi.fn()
    render(<Failure error={new Error('falha')} reset={reset} />)

    expect(screen.getByRole('alert').textContent).toMatch(/Não foi possível abrir/)
    fireEvent.click(screen.getByRole('button', { name: /Tentar de novo/ }))
    expect(reset).toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalled()
  })
})
