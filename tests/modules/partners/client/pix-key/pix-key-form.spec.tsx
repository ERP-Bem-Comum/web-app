import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'

import { useActFormController } from '#modules/partners/client/act-create/components/act-form.controller.ts'
import { useCollaboratorDetailFormController } from '#modules/partners/client/collaborator-detail/components/collaborator-detail-form.controller.ts'
import type { CollaboratorDetail } from '#modules/partners/client/data/model/collaborator.model.ts'
import { useCollaboratorFormController } from '#modules/partners/client/collaborator-create/components/collaborator-form.controller.ts'
import { useFinancierFormController } from '#modules/partners/client/financier-create/components/financier-form.controller.ts'
import { FinancierDetailContent } from '#modules/partners/client/financier-detail/components/financier-detail-content.component.tsx'
import { SupplierForm } from '#modules/partners/client/supplier-create/components/supplier-form.component.tsx'
import {
  useSupplierFormController,
  type SupplierFormValues,
} from '#modules/partners/client/supplier-create/components/supplier-form.controller.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import type { PixKey, PixKeyError, PixKeyType } from '#shared/payment/pix-key.ts'

afterEach(cleanup)

const noop = (): void => undefined
const refusal = (code: string): string => ptBR[`partners.pixKey.refusal.${code}`] ?? `sem texto: ${code}`

const supplier = (pixKey: PixKey | null): SupplierFormValues => ({
  personType: 'PJ',
  name: 'Acme',
  corporateName: 'Acme LTDA',
  fantasyName: 'Acme',
  email: 'c@acme.dev',
  document: '12345678000190',
  serviceCategory: 'Limpeza',
  bankAccount: null,
  pixKey,
  serviceRating: null,
  ratingComment: null,
})

const financier = (pixKey: PixKey | null) => ({
  name: 'Fundo',
  corporateName: 'Fundo SA',
  legalRepresentative: 'Ana',
  cnpj: '12345678000190',
  telephone: '8532221111',
  address: 'Rua A, 1',
  bankAccount: null,
  pixKey,
})

const actValues = (pixKey: PixKey | null) => ({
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
  pixKey,
})

const collaborator = (pixKey: PixKey | null) => ({
  name: 'Ana',
  email: 'ana@org.dev',
  cpf: '11144477735',
  occupationArea: 'PARC' as const,
  role: 'Analista',
  startOfContract: '2026-01-01',
  employmentRelationship: 'CLT' as const,
  territory: null,
  bankAccount: null,
  pixKey,
})

type Submitted = (values: Readonly<{ pixKey: PixKey | null }>) => void

type PixForm = Readonly<{
  errors: Readonly<Record<string, boolean>>
  pixKeyError: PixKeyError | null
  setField: ((key: 'pixKeyType', value: PixKeyType) => void) & ((key: 'pixKey', value: string) => void)
  submit: () => void
}>

type UsePixForm = (stored: PixKey | null, onSubmit: Submitted) => PixForm

const useSupplierPix: UsePixForm = (stored, onSubmit) =>
  useSupplierFormController({ initial: supplier(stored), onSubmit })

const useFinancierPix: UsePixForm = (stored, onSubmit) =>
  useFinancierFormController({ initial: financier(stored), onSubmit })

const useActPix: UsePixForm = (stored, onSubmit) =>
  useActFormController({ initial: actValues(stored), onSubmit })

const useCollaboratorPix: UsePixForm = (stored, onSubmit) =>
  useCollaboratorFormController({ initial: collaborator(stored), onSubmit })

const FORMS: Readonly<Record<string, UsePixForm>> = {
  fornecedor: useSupplierPix,
  financiador: useFinancierPix,
  acordo: useActPix,
  colaborador: useCollaboratorPix,
}

for (const [name, useForm] of Object.entries(FORMS)) {
  describe(`chave Pix no formulário: ${name}`, () => {
    const submit = (informed: PixKey, stored: PixKey | null = null) => {
      const onSubmit = vi.fn<Submitted>()
      const { result } = renderHook(() => useForm(stored, onSubmit))
      act(() => {
        result.current.setField('pixKeyType', informed.keyType)
        result.current.setField('pixKey', informed.key)
      })
      act(() => {
        result.current.submit()
      })
      return { controller: result.current, onSubmit }
    }

    it('[135 @CT-001] celular vira chave no formato do banco', () => {
      const { onSubmit } = submit({ keyType: 'phone', key: '(85) 99999-9999' })

      expect(onSubmit.mock.calls[0]?.[0].pixKey).toEqual({ keyType: 'phone', key: '+5585999999999' })
    })

    it('recusa a chave que não corresponde ao tipo e guarda o motivo', () => {
      const { controller, onSubmit } = submit({ keyType: 'cpf', key: '111.444.777-00' })

      expect(onSubmit).not.toHaveBeenCalled()
      expect(controller.pixKeyError).toBe('invalid-cpf')
      expect(controller.errors).toEqual({ 'pixKey.key': true })
    })

    it('aceita sem alteração a chave gravada que só a regra do front recusaria', () => {
      const stored: PixKey = { keyType: 'cpf', key: '111.444.777-00' }
      const { onSubmit } = submit(stored, stored)

      expect(onSubmit.mock.calls[0]?.[0].pixKey).toEqual(stored)
    })
  })
}

describe('chave Pix no detalhe do colaborador', () => {
  const detail = (pixKey: PixKey | null): CollaboratorDetail => ({
    ...collaborator(pixKey),
    pixKey: pixKey === null ? null : { ...pixKey, needsCorrection: false },
    id: 'c1',
    registration: 'complete',
    activation: 'active',
    contractCount: 0,
    pixKeyNeedsCorrection: false,
  })

  const edit = (informed: PixKey, stored: PixKey | null) => {
    const { result } = renderHook(() => useCollaboratorDetailFormController(detail(stored)))
    act(() => {
      result.current.setField('pixKeyType', informed.keyType)
      result.current.setField('pixKey', informed.key)
    })
    act(() => {
      result.current.validate(detail(stored))
    })
    return result.current
  }

  it('recusa a chave alterada que não corresponde ao tipo e guarda o motivo', () => {
    const controller = edit({ keyType: 'cpf', key: '111.444.777-00' }, null)

    expect(controller.errors['pixKey.key']).toBe(true)
    expect(controller.pixKeyError).toBe('invalid-cpf')
  })

  it('envia a chave nova normalizada', () => {
    const controller = edit({ keyType: 'cpf', key: '111.444.777-35' }, null)

    expect(controller.buildPre().pixKey).toEqual({ keyType: 'cpf', key: '11144477735' })
  })

  it('mantém sem alteração a chave gravada que só a regra do front recusaria', () => {
    const stored: PixKey = { keyType: 'cpf', key: '111.444.777-00' }
    const controller = edit(stored, stored)

    expect(controller.pixKeyError).toBeNull()
    expect(controller.buildPre().pixKey).toEqual(stored)
  })
})

const REFUSED: readonly Readonly<{ keyType: PixKey['keyType']; key: string; reason: string }>[] = [
  { keyType: 'phone', key: '(85) 3222-1111', reason: 'invalid-pix-key' },
  { keyType: 'phone', key: '(20) 99999-9999', reason: 'telephone-unknown-area-code' },
  { keyType: 'phone', key: '(85) 69999-9999', reason: 'telephone-invalid-mobile' },
  { keyType: 'cpf', key: '111.444.777-00', reason: 'invalid-cpf' },
  { keyType: 'cnpj', key: '11.222.333/0001-00', reason: 'invalid-cnpj' },
  { keyType: 'email', key: 'financeiro@', reason: 'email-invalid-format' },
  { keyType: 'random-key', key: '1234', reason: 'invalid-pix-key' },
]

describe('chave Pix na tela', () => {
  function SupplierHarness({ onSubmit }: Readonly<{ onSubmit: () => void }>): ReactNode {
    const controller = useSupplierFormController({ initial: supplier(null), onSubmit })
    return (
      <SupplierForm
        controller={controller}
        categories={['Limpeza']}
        canEditSensitive
        running={false}
        errorTag={null}
        onCancel={noop}
        onBack={noop}
      />
    )
  }

  for (const { keyType, key, reason } of REFUSED) {
    it(`[135 @CT-002] ${keyType} "${key}" mostra o motivo ${reason} e não salva`, () => {
      const onSubmit = vi.fn()
      render(<SupplierHarness onSubmit={onSubmit} />)

      fireEvent.change(screen.getByLabelText('Tipo de chave'), { target: { value: keyType } })
      fireEvent.change(screen.getByLabelText('Chave PIX'), { target: { value: key } })
      fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))

      expect(screen.getByText(refusal(reason))).toBeTruthy()
      expect(onSubmit).not.toHaveBeenCalled()
    })
  }

  it('o detalhe do financiador mostra o motivo no campo da chave', () => {
    function Harness(): ReactNode {
      const controller = useFinancierFormController({
        initial: financier({ keyType: 'phone', key: '8532221111' }),
        onSubmit: noop,
      })
      return (
        <>
          <FinancierDetailContent controller={controller} editing activation="active" />
          <button type="button" onClick={controller.submit}>
            salvar
          </button>
        </>
      )
    }
    render(<Harness />)

    fireEvent.click(screen.getByText('salvar'))

    expect(screen.getByText(refusal('invalid-pix-key'))).toBeTruthy()
  })
})
