import type { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { ActForm } from '#modules/partners/client/act-create/components/act-form.component.tsx'
import { useActFormController } from '#modules/partners/client/act-create/components/act-form.controller.ts'
import { ActDetailContent } from '#modules/partners/client/act-detail/components/act-detail-content.component.tsx'
import { CollaboratorForm } from '#modules/partners/client/collaborator-create/components/collaborator-form.component.tsx'
import { useCollaboratorFormController } from '#modules/partners/client/collaborator-create/components/collaborator-form.controller.ts'
import { CollaboratorDetailContent } from '#modules/partners/client/collaborator-detail/components/collaborator-detail-content.component.tsx'
import { useCollaboratorDetailFormController } from '#modules/partners/client/collaborator-detail/components/collaborator-detail-form.controller.ts'
import { FinancierForm } from '#modules/partners/client/financier-create/components/financier-form.component.tsx'
import { useFinancierFormController } from '#modules/partners/client/financier-create/components/financier-form.controller.ts'
import { FinancierDetailContent } from '#modules/partners/client/financier-detail/components/financier-detail-content.component.tsx'
import { SupplierForm } from '#modules/partners/client/supplier-create/components/supplier-form.component.tsx'
import { useSupplierFormController } from '#modules/partners/client/supplier-create/components/supplier-form.controller.ts'
import { SupplierDetailContent } from '#modules/partners/client/supplier-detail/components/supplier-detail-content.component.tsx'
import type { PixKey } from '#shared/payment/pix-key.ts'

afterEach(cleanup)

const noop = (): void => undefined

type Stored = Readonly<{ pixKey: PixKey }>

const actions = { running: false, errorTag: null, onCancel: noop, onBack: noop }

const supplier = (pixKey: PixKey) => ({
  personType: 'PJ' as const,
  name: 'Acme',
  corporateName: 'Acme LTDA',
  fantasyName: 'Acme',
  email: 'c@acme.dev',
  document: '11222333000181',
  serviceCategory: 'Limpeza',
  bankAccount: null,
  pixKey,
  serviceRating: null,
  ratingComment: null,
})

const financier = (pixKey: PixKey) => ({
  name: 'Fundo',
  corporateName: 'Fundo SA',
  legalRepresentative: 'Ana',
  cnpj: '11222333000181',
  telephone: '8532221111',
  address: 'Rua A, 1',
  bankAccount: null,
  pixKey,
})

const agreement = (pixKey: PixKey) => ({
  actNumber: '1/2026',
  name: 'Acordo',
  email: 'a@org.dev',
  cnpj: '11222333000181',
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

const collaborator = (pixKey: PixKey) => ({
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

function SupplierCreate({ pixKey }: Stored): ReactNode {
  const controller = useSupplierFormController({ initial: supplier(pixKey), onSubmit: noop })
  return <SupplierForm controller={controller} categories={['Limpeza']} canEditSensitive {...actions} />
}

function SupplierDetail({ pixKey }: Stored): ReactNode {
  const controller = useSupplierFormController({ initial: supplier(pixKey), onSubmit: noop })
  return (
    <SupplierDetailContent
      controller={controller}
      editing
      canViewSensitive
      documentLocked={false}
      activation="active"
      categories={['Limpeza']}
    />
  )
}

function FinancierCreate({ pixKey }: Stored): ReactNode {
  const controller = useFinancierFormController({ initial: financier(pixKey), onSubmit: noop })
  return <FinancierForm controller={controller} {...actions} />
}

function FinancierDetail({ pixKey }: Stored): ReactNode {
  const controller = useFinancierFormController({ initial: financier(pixKey), onSubmit: noop })
  return <FinancierDetailContent controller={controller} editing activation="active" />
}

function ActCreate({ pixKey }: Stored): ReactNode {
  const controller = useActFormController({ initial: agreement(pixKey), onSubmit: noop })
  return <ActForm controller={controller} {...actions} />
}

function ActDetail({ pixKey }: Stored): ReactNode {
  const controller = useActFormController({ initial: agreement(pixKey), onSubmit: noop })
  return <ActDetailContent controller={controller} editing active />
}

function CollaboratorCreate({ pixKey }: Stored): ReactNode {
  const controller = useCollaboratorFormController({ initial: collaborator(pixKey), onSubmit: noop })
  return <CollaboratorForm controller={controller} {...actions} />
}

function CollaboratorDetail({ pixKey }: Stored): ReactNode {
  const controller = useCollaboratorDetailFormController({
    ...collaborator(pixKey),
    pixKey: { ...pixKey, needsCorrection: false },
    id: 'c1',
    registration: 'complete',
    activation: 'active',
    contractCount: 0,
    pixKeyNeedsCorrection: false,
  })
  return <CollaboratorDetailContent controller={controller} editing showComplete={false} preTitle="Dados" />
}

type PixScreen = Readonly<{ name: string; keyId: string; Page: (props: Stored) => ReactNode }>

const SCREENS: readonly PixScreen[] = [
  { name: 'cadastro de fornecedor', keyId: 'sup-pix-key', Page: SupplierCreate },
  { name: 'detalhe de fornecedor', keyId: 'sd-pixKey', Page: SupplierDetail },
  { name: 'cadastro de financiador', keyId: 'fin-pix-key', Page: FinancierCreate },
  { name: 'detalhe de financiador', keyId: 'fd-pixKey', Page: FinancierDetail },
  { name: 'cadastro de acordo', keyId: 'act-pix-key', Page: ActCreate },
  { name: 'detalhe de acordo', keyId: 'ad-pixKey', Page: ActDetail },
  { name: 'cadastro de colaborador', keyId: 'collab-pix-key', Page: CollaboratorCreate },
  { name: 'detalhe de colaborador', keyId: 'cd-pixKey', Page: CollaboratorDetail },
]

const MOBILE: PixKey = { keyType: 'phone', key: '+5585999999999' }

for (const { name, keyId, Page } of SCREENS) {
  describe(`máscara da chave Pix: ${name}`, () => {
    const field = (): HTMLInputElement => {
      const element = document.getElementById(keyId)
      if (!(element instanceof HTMLInputElement)) throw new Error(`campo ausente: ${keyId}`)
      return element
    }
    const chooseType = (keyType: string): void => {
      fireEvent.change(screen.getByLabelText(/^Tipo de chave/), { target: { value: keyType } })
    }

    it('mostra formatada a chave gravada', () => {
      render(<Page pixKey={MOBILE} />)

      expect(field().value).toBe('(85) 99999-9999')
    })

    it('[135 @CT-005] formata a chave digitada conforme o tipo', () => {
      render(<Page pixKey={MOBILE} />)

      fireEvent.change(field(), { target: { value: '85999887766' } })
      expect(field().value).toBe('(85) 99988-7766')
      expect(field().inputMode).toBe('tel')

      chooseType('cpf')
      fireEvent.change(field(), { target: { value: '11144477735' } })
      expect(field().value).toBe('111.444.777-35')
    })

    it('[135 @CT-006] mostra como foi gravada a chave que não cabe na máscara', () => {
      render(<Page pixKey={{ keyType: 'phone', key: 'maria@acme.dev' }} />)

      expect(field().value).toBe('maria@acme.dev')
    })

    it('[135 @CT-007] trocar para chave aleatória esvazia o campo', () => {
      render(<Page pixKey={MOBILE} />)

      chooseType('random-key')

      expect(field().value).toBe('')
    })
  })
}
