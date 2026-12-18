import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { LancarDocumentoPage } from '#modules/financial/client/document-create/page/lancar-documento.page.tsx'
import type {
  DocumentIdentity,
  DraftForm,
  DraftWriteInput,
  DuplicateNotice,
  WriteRejection,
} from '#modules/financial/client/data/model/document-write.model.ts'
import type {
  CreateDocumentInput,
  DocumentDetail,
} from '#modules/financial/client/data/model/document.model.ts'
import type { FinancialError } from '#modules/financial/client/data/repository/financial-error.ts'
import { err, ok, type Result } from '#shared/primitives/result.ts'

import { EMPTY_DETAIL } from '../../fixtures/document-detail.ts'

type Written = Promise<Result<DocumentDetail, WriteRejection>>

/** Servidor simulado, com as recusas do ciclo de vida do rascunho do core-api. */
export type FakeServer = Readonly<{
  documents: () => readonly DocumentDetail[]
  /** Gravações recebidas, em ordem, inclusive as recusadas. */
  writes: () => readonly Readonly<{ route: string; form: DraftForm }>[]
  create: (input: CreateDocumentInput) => Written
  updateDraft: (input: DraftWriteInput) => Written
  submitDraft: (input: DraftWriteInput) => Written
  getById: (id: string) => Promise<Result<DocumentDetail, FinancialError>>
  findDuplicate: (identity: DocumentIdentity) => Promise<Result<DuplicateNotice | null, FinancialError>>
  colleagueEdits: (id: string, changes: Partial<DocumentDetail>) => void
  colleagueSubmits: (id: string) => void
  colleagueDeletes: (id: string) => void
  breakDuplicateCheck: () => void
}>

/** Conta-débito encerrada no servidor simulado. */
export const CLOSED_ACCOUNT = 'account-closed'

const identityPart = (value: string | null | undefined): string => (value ?? '').replace(/^0+(?=.)/, '')

const identityOf = (note: Partial<DocumentDetail> | DocumentIdentity): string =>
  [note.supplierRef, note.type, identityPart(note.documentNumber), identityPart(note.series)].join('|')

const formFieldsOf = ({ asDraft: _draft, sourceFile: _file, ...form }: CreateDocumentInput): DraftForm => form

const defined = (form: DraftForm): Partial<DocumentDetail> =>
  Object.fromEntries(Object.entries(form).filter(([, value]) => value !== undefined))

/**
 * Cria o servidor simulado.
 *
 * @returns Um servidor vazio.
 */
export const createFakeServer = (): FakeServer => {
  const documents = new Map<string, DocumentDetail>()
  const writes: { route: string; form: DraftForm }[] = []
  let duplicateCheckIsUp = true
  let created = 0

  const launchedLike = (note: Partial<DocumentDetail> | DocumentIdentity): DocumentDetail | undefined =>
    [...documents.values()].find(
      (document) => document.status !== 'Rascunho' && identityOf(document) === identityOf(note),
    )

  const store = (detail: DocumentDetail): Written => {
    documents.set(detail.id, detail)
    return Promise.resolve(ok(detail))
  }

  const launchRefusal = (form: DraftForm): WriteRejection | null => {
    const existing = launchedLike({ ...EMPTY_DETAIL, ...defined(form) })
    if (existing !== undefined) return { kind: 'duplicate', existingDocumentId: existing.id }
    return form.contaDebitoRef === CLOSED_ACCOUNT ? { kind: 'debit-account-closed' } : null
  }

  const openedDraft = ({ id, version }: DraftWriteInput): Result<DocumentDetail, WriteRejection> => {
    const draft = documents.get(id)
    if (draft === undefined) return err({ kind: 'deleted' })
    if (draft.status !== 'Rascunho') return err({ kind: 'already-submitted' })
    return draft.version === version ? ok(draft) : err({ kind: 'changed-by-other' })
  }

  const replace = (id: string, changes: Partial<DocumentDetail>): void => {
    const current = documents.get(id)
    if (current === undefined) throw new Error(`documento ausente: ${id}`)
    documents.set(id, { ...current, ...changes, version: current.version + 1 })
  }

  return {
    documents: () => [...documents.values()],
    writes: () => writes,
    create: (input) => {
      const form = formFieldsOf(input)
      writes.push({ route: input.sourceFile === undefined ? 'create' : 'create-with-file', form })
      const refusal = input.asDraft === true ? null : launchRefusal(form)
      if (refusal !== null) return Promise.resolve(err(refusal))
      created += 1
      return store({
        ...EMPTY_DETAIL,
        ...defined(form),
        id: `doc-${String(created)}`,
        status: input.asDraft === true ? 'Rascunho' : 'Aberto',
      })
    },
    updateDraft: (input) => {
      writes.push({ route: 'update', form: input.form })
      const draft = openedDraft(input)
      if (!draft.ok) return Promise.resolve(draft)
      return store({ ...EMPTY_DETAIL, ...defined(input.form), id: input.id, version: input.version + 1 })
    },
    submitDraft: (input) => {
      writes.push({ route: 'submit', form: input.form })
      const draft = openedDraft(input)
      if (!draft.ok) return Promise.resolve(draft)
      const refusal = launchRefusal(input.form)
      if (refusal !== null) return Promise.resolve(err(refusal))
      return store({
        ...EMPTY_DETAIL,
        ...defined(input.form),
        id: input.id,
        status: 'Aberto',
        version: input.version + 1,
      })
    },
    getById: (id) => {
      const found = documents.get(id)
      return Promise.resolve(found === undefined ? err('not-found') : ok(found))
    },
    findDuplicate: (identity) => {
      if (!duplicateCheckIsUp) return Promise.resolve(err('server'))
      const existing = launchedLike(identity)
      return Promise.resolve(ok(existing === undefined ? null : { existingDocumentId: existing.id }))
    },
    colleagueEdits: replace,
    colleagueSubmits: (id) => {
      replace(id, { status: 'Aberto' })
    },
    colleagueDeletes: (id) => {
      documents.delete(id)
    },
    breakDuplicateCheck: () => {
      duplicateCheckIsUp = false
    },
  }
}

/** Rascunho com todos os campos que a tela grava. */
export const COMPLETE_DRAFT: CreateDocumentInput = {
  type: 'NFS-e',
  documentNumber: '1234',
  series: 'A1',
  supplierRef: 'supplier-1',
  payeeKind: 'supplier',
  approverRef: 'approver-1',
  contractRef: 'contract-1',
  contaDebitoRef: 'account-1',
  paymentMethod: 'PIX',
  paymentDetail: 'combinado por e-mail',
  competencia: '2026-12',
  grossValueCents: '10000',
  discountsCents: '1000',
  interestCents: '400',
  retentions: [{ type: 'ISS', baseCents: '10000', rateBps: 500, valueCents: '500' }],
  registeredTaxes: [{ type: 'CBS', baseCents: '10000', rateBps: 90, valueCents: '90' }],
  issueDate: '2026-12-01',
  dueDate: '2026-12-30',
  description: 'Consultoria de novembro',
  programRef: 'program-1',
  budgetPlanRef: '00000000-0000-4000-8000-000000000005',
  costCenterRef: 'cost-center-1',
  categoryRef: 'category-1',
  subcategoryRef: 'subcategory-1',
  asDraft: true,
}

/** Campos do {@link COMPLETE_DRAFT}, sem a marca de rascunho. */
export const COMPLETE_FORM: DraftForm = formFieldsOf(COMPLETE_DRAFT)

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
