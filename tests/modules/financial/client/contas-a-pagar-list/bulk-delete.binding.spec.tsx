import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { deleteFailures } from '#modules/financial/client/contas-a-pagar-list/bulk-delete.view-model.ts'
import { useBulkDelete } from '#modules/financial/client/contas-a-pagar-list/bulk-delete.binding.ts'
import type { WriteRejection } from '#modules/financial/client/data/model/document-write.model.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { err, ok, type Result } from '#shared/primitives/result.ts'

const cancel = vi.hoisted(() => vi.fn())

vi.mock('#modules/financial/client/data/repository/financial.repository.instance.ts', () => ({
  financialRepository: { cancel },
}))

const TARGETS = [
  { id: 'doc-1', version: 1, documentNumber: '0001' },
  { id: 'doc-2', version: 4, documentNumber: '0002' },
]

afterEach(() => {
  cleanup()
  cancel.mockReset()
})

const setup = (...results: readonly Result<void, WriteRejection>[]) => {
  for (const result of results) cancel.mockResolvedValueOnce(result)
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }): ReactNode => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const onFinished = vi.fn()
  const hook = renderHook(() => useBulkDelete(onFinished), { wrapper })
  return { hook, onFinished }
}

const text = (tag: string): string => ptBR[tag] ?? ''

describe('excluir documentos da lista', () => {
  it('rascunho sem número não mostra o traço da lista como se fosse o número', () => {
    const draft = { id: 'doc-3', version: 0, documentNumber: '—' }
    expect(deleteFailures([draft], [err({ kind: 'deleted' })])).toMatchObject([
      { id: 'doc-3', documentNumber: null },
    ])
  })

  it('envia a versão que estava na lista e avisa que tudo foi excluído', async () => {
    const { hook, onFinished } = setup(ok(undefined), ok(undefined))
    act(() => {
      hook.result.current.remove(TARGETS)
    })

    await waitFor(() => {
      expect(onFinished).toHaveBeenCalledWith({ allDeleted: true })
    })
    expect(cancel.mock.calls).toEqual([[{ id: 'doc-1', version: 1 }], [{ id: 'doc-2', version: 4 }]])
    expect(hook.result.current.failures).toEqual([])
  })

  for (const { kind, message } of [
    { kind: 'changed-by-other', message: /outra pessoa alterou/i },
    { kind: 'already-submitted', message: /já foi concluído/ },
    { kind: 'deleted', message: /já foi excluído/ },
  ] as const) {
    it(`[136 @CT-404] recusa "${kind}" diz qual documento e o motivo`, async () => {
      const { hook, onFinished } = setup(ok(undefined), err({ kind }))
      act(() => {
        hook.result.current.remove(TARGETS)
      })

      await waitFor(() => {
        expect(onFinished).toHaveBeenCalledWith({ allDeleted: false })
      })
      expect(hook.result.current.failures).toHaveLength(1)
      const [failure] = hook.result.current.failures
      expect(failure?.documentNumber).toBe('0002')
      expect(text(failure?.tag ?? '')).toMatch(message)
    })
  }

  it('outra falha usa a mensagem do core-api', async () => {
    const { hook, onFinished } = setup(
      err({ kind: 'failure', error: 'conflict', message: 'Operação não permitida.' }),
    )
    act(() => {
      hook.result.current.remove(TARGETS.slice(0, 1))
    })

    await waitFor(() => {
      expect(onFinished).toHaveBeenCalled()
    })
    expect(hook.result.current.failures).toEqual([
      {
        id: 'doc-1',
        documentNumber: '0001',
        message: 'Operação não permitida.',
        tag: 'financial.error.conflict',
      },
    ])
  })
})
