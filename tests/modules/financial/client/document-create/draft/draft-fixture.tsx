import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { LancarDocumentoPage } from '#modules/financial/client/document-create/page/lancar-documento.page.tsx'
import type {
  CreateDocumentInput,
  DocumentDetail,
} from '#modules/financial/client/data/model/document.model.ts'
import type { FinancialError } from '#modules/financial/client/data/repository/financial-error.ts'
import { err, ok, type Result } from '#shared/primitives/result.ts'

/** Documento guardado pelo servidor simulado, com o que foi enviado por último. */
export type StoredDocument = Readonly<{ detail: DocumentDetail; sent: CreateDocumentInput }>

/** Servidor simulado: guarda documentos e recusa nota já lançada, como o core-api. */
export type FakeServer = Readonly<{
  documents: () => readonly StoredDocument[]
  create: (input: CreateDocumentInput) => Promise<Result<DocumentDetail, FinancialError>>
  getById: (id: string) => Promise<Result<DocumentDetail, FinancialError>>
  remove: (id: string) => void
}>

const identityPart = (value: string | null | undefined): string => (value ?? '').replace(/^0+(?=.)/, '')

const identityOf = (input: CreateDocumentInput): string =>
  [input.supplierRef, input.type, identityPart(input.documentNumber), identityPart(input.series)].join('|')

const toDetail = (id: string, input: CreateDocumentInput): DocumentDetail => ({
  id,
  status: input.asDraft === true ? 'Rascunho' : 'Aberto',
  type: input.type ?? null,
  documentNumber: input.documentNumber ?? null,
  supplierRef: input.supplierRef ?? null,
  paymentMethod: input.paymentMethod ?? null,
  paymentDetail: input.paymentDetail ?? null,
  competencia: input.competencia ?? null,
  grossValueCents: input.grossValueCents ?? null,
  netValueCents: null,
  issueDate: input.issueDate ?? null,
  dueDate: input.dueDate ?? null,
  description: input.description ?? null,
  budgetPlanRef: input.budgetPlanRef ?? null,
  categoryRef: input.categoryRef ?? null,
  subcategoryRef: input.subcategoryRef ?? null,
  costCenterRef: input.costCenterRef ?? null,
  programRef: input.programRef ?? null,
  payables: [],
  version: 0,
  attachment: null,
})

/**
 * Cria o servidor simulado.
 *
 * @returns Um servidor vazio.
 */
export const createFakeServer = (): FakeServer => {
  const documents = new Map<string, StoredDocument>()
  return {
    documents: () => [...documents.values()],
    create: (input) => {
      const launched = [...documents.values()].filter(({ detail }) => detail.status !== 'Rascunho')
      const isDuplicate = launched.some(({ sent }) => identityOf(sent) === identityOf(input))
      if (input.asDraft !== true && isDuplicate) return Promise.resolve(err('conflict'))
      const detail = toDetail(`doc-${String(documents.size + 1)}`, input)
      documents.set(detail.id, { detail, sent: input })
      return Promise.resolve(ok(detail))
    },
    getById: (id) => {
      const found = documents.get(id)
      return Promise.resolve(found === undefined ? err('not-found') : ok(found.detail))
    },
    remove: (id) => {
      documents.delete(id)
    },
  }
}

/** Rascunho com todos os campos que a tela grava. */
export const COMPLETE_DRAFT: CreateDocumentInput = {
  type: 'NFS-e',
  documentNumber: '1234',
  series: 'A1',
  supplierRef: 'supplier-1',
  paymentMethod: 'PIX',
  competencia: '2026-12',
  grossValueCents: '10000',
  discountsCents: '1000',
  interestCents: '400',
  approverRef: 'approver-1',
  contaDebitoRef: 'account-1',
  retentions: [{ type: 'ISS', baseCents: '10000', rateBps: 500, valueCents: '500' }],
  registeredTaxes: [{ type: 'CBS', baseCents: '10000', rateBps: 90, valueCents: '90' }],
  issueDate: '2026-12-01',
  dueDate: '2026-12-30',
  description: 'Consultoria de novembro',
  asDraft: true,
}

/**
 * Abre a tela Lançar Documento.
 *
 * @param documentId - Documento a reabrir; sem ele, a tela abre vazia.
 */
export const openScreen = (documentId?: string): void => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <LancarDocumentoPage {...(documentId === undefined ? {} : { documentId })} />
    </QueryClientProvider>,
  )
}

/**
 * Espera a tela mostrar o documento reaberto.
 *
 * @param documentNumber - Número do documento.
 */
export const waitForDocument = async (documentNumber: string): Promise<void> => {
  await screen.findByDisplayValue(documentNumber)
}
