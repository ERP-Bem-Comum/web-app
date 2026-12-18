import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { err, ok } from '#shared/primitives/result.ts'
import { hydrateFieldsFromDetail } from '#modules/financial/client/document-create/document-hydration.view.ts'
import {
  documentModeOf,
  type DocumentMode,
} from '#modules/financial/client/document-create/document-mode.view.ts'
import {
  duplicateFileNotice,
  loadFailureNotice,
  rejectionNotice,
} from '#modules/financial/client/document-create/document-notice.view.ts'
import type { DocumentContent } from '#modules/financial/client/document-create/document-payload.view.ts'
import { identityOfReading } from '#modules/financial/client/document-create/document-reading.view.ts'
import { documentWriterFor } from '#modules/financial/client/document-create/document-writer.mutation.ts'
import type { WriteRejection } from '#modules/financial/client/data/model/document-write.model.ts'
import type { DocumentDetail, DocumentStatus } from '#modules/financial/client/data/model/document.model.ts'

import { EMPTY_DETAIL } from '../../fixtures/document-detail.ts'

type Port = Parameters<typeof documentWriterFor>[2]

const SAVED: DocumentDetail = {
  ...EMPTY_DETAIL,
  id: 'doc-7',
  version: 4,
  type: 'Fatura',
  documentNumber: '1234',
  supplierRef: 'supplier-1',
  paymentMethod: 'PIX',
  grossValueCents: '10000',
  dueDate: '2026-12-30',
}

const contentOf = (saved: DocumentDetail): DocumentContent => ({
  fields: hydrateFieldsFromDetail(saved),
  link: { contract: null, contractRef: undefined, inherited: null },
  payeeKind: undefined,
  saved,
})

const recordingPort = (): Readonly<{ port: Port; calls: [string, unknown][] }> => {
  const calls: [string, unknown][] = []
  const record = (name: string) => (input: unknown) => {
    calls.push([name, input])
    return Promise.resolve(ok(SAVED))
  }
  return {
    calls,
    port: {
      create: record('create'),
      updateDraft: record('updateDraft'),
      submitDraft: record('submitDraft'),
      adjust: record('adjust'),
    },
  }
}

describe('modo da tela', () => {
  const parent = {
    id: 'p0',
    kind: 'Parent',
    retentionType: null,
    valueCents: '10000',
    paymentMethodChangedAt: null,
  } as const
  const CASES: readonly (readonly [DocumentStatus, DocumentMode])[] = [
    ['Rascunho', 'draft'],
    ['Aberto', 'edit'],
    ['Aprovado', 'approved'],
    ['Transmitido', 'view'],
    ['Pago', 'view'],
    ['Conciliado', 'view'],
    ['Recusado', 'view'],
  ]
  for (const [status, mode] of CASES) {
    it(`${status} abre em ${mode}`, () => {
      assert.equal(documentModeOf(true, { ...SAVED, status, payables: [{ ...parent, status }] }), mode)
    })
  }
  it('sem endereço é documento novo; com endereço ainda sem documento, só consulta', () => {
    assert.equal(documentModeOf(false, null), 'create')
    assert.equal(documentModeOf(true, null), 'view')
  })
})

describe('gravação conforme o modo', () => {
  it('documento novo cria, com o comprovante enviado', async () => {
    const { port, calls } = recordingPort()
    const writer = documentWriterFor('create', null, port)
    const content = { ...contentOf(SAVED), saved: null }
    const file = new File(['<xml/>'], 'nota.xml', { type: 'text/xml' })

    await writer.saveDraft?.(content, file)
    await writer.submit?.(content, null)

    assert.equal(calls.length, 2)
    const [draft, launch] = calls.map(([, input]) => input as Record<string, unknown>)
    assert.equal(draft?.asDraft, true)
    assert.deepEqual(draft.sourceFile, {
      fileName: 'nota.xml',
      mimeType: 'text/xml',
      base64: btoa('<xml/>'),
    })
    assert.equal(launch?.asDraft, undefined)
    assert.equal(launch?.sourceFile, undefined)
  })

  it('arquivo de formato não aceito não impede criar', async () => {
    const { port, calls } = recordingPort()
    const writer = documentWriterFor('create', null, port)
    await writer.submit?.({ ...contentOf(SAVED), saved: null }, new File(['x'], 'nota.txt'))

    assert.equal((calls[0]?.[1] as Record<string, unknown>).sourceFile, undefined)
  })

  it('rascunho grava no mesmo documento, com a versão aberta', async () => {
    const { port, calls } = recordingPort()
    const writer = documentWriterFor('draft', SAVED, port)
    await writer.saveDraft?.(contentOf(SAVED), null)
    await writer.submit?.(contentOf(SAVED), null)

    assert.deepEqual(
      calls.map(([name, input]) => [name, (input as DocumentDetail).id, (input as DocumentDetail).version]),
      [
        ['updateDraft', 'doc-7', 4],
        ['submitDraft', 'doc-7', 4],
      ],
    )
  })

  it('documento Aberto ajusta e não oferece rascunho', async () => {
    const { port, calls } = recordingPort()
    const saved: DocumentDetail = { ...SAVED, status: 'Aberto' }
    const writer = documentWriterFor('edit', saved, port)

    assert.equal(writer.saveDraft, null)
    await writer.submit?.(contentOf(saved), null)
    assert.equal(calls[0]?.[0], 'adjust')
  })

  it('recusa do ajuste leva a mensagem do core-api', async () => {
    const saved: DocumentDetail = { ...SAVED, status: 'Aberto' }
    const port: Port = {
      ...recordingPort().port,
      adjust: () => Promise.resolve(err({ error: 'conflict', message: 'Forma já trocada.' })),
    }
    assert.deepEqual(await documentWriterFor('edit', saved, port).submit?.(contentOf(saved), null), {
      ok: false,
      error: { kind: 'failure', error: 'conflict', message: 'Forma já trocada.' },
    })
  })

  it('Aprovado sem mudança não tem o que gravar', async () => {
    const { port, calls } = recordingPort()
    const saved: DocumentDetail = { ...SAVED, status: 'Aprovado' }
    const writer = documentWriterFor('approved', saved, port)

    assert.equal(writer.canSubmit(hydrateFieldsFromDetail(saved)), false)
    assert.equal((await writer.submit?.(contentOf(saved), null))?.ok, false)
    assert.deepEqual(calls, [])
  })

  it('consulta não grava', () => {
    const writer = documentWriterFor('view', SAVED, recordingPort().port)
    assert.equal(writer.saveDraft, null)
    assert.equal(writer.submit, null)
    assert.equal(writer.canSubmit(hydrateFieldsFromDetail(SAVED)), false)
  })
})

describe('avisos', () => {
  const REJECTIONS: readonly WriteRejection[] = [
    { kind: 'duplicate', existingDocumentId: 'doc-1' },
    { kind: 'changed-by-other' },
    { kind: 'already-submitted' },
    { kind: 'deleted' },
    { kind: 'incomplete', missingFields: ['dueDate'] },
    { kind: 'debit-account-closed' },
    { kind: 'debit-account-not-found' },
    { kind: 'failure', error: 'server', message: null },
  ]

  it('[136 @CT-401] cada recusa tem um texto próprio', () => {
    const texts = REJECTIONS.map((rejection) => ptBR[rejectionNotice(rejection, 'doc-7').tag])

    assert.ok(texts.every((text) => text !== undefined))
    assert.equal(new Set(texts).size, REJECTIONS.length)
  })

  it('[136 @CT-402] a recusa por dados incompletos diz os campos, e todos têm nome', () => {
    const fields = [
      'type',
      'documentNumber',
      'supplierRef',
      'paymentMethod',
      'grossValueCents',
      'dueDate',
      'accessKey',
    ] as const
    const notice = rejectionNotice({ kind: 'incomplete', missingFields: fields }, 'doc-7')

    assert.deepEqual(notice.missingFields, fields)
    for (const field of fields) assert.ok(ptBR[`financial.write.missing.${field}`])
  })

  it('[136 @CT-302] sem o documento existente, a recusa não oferece abri-lo', () => {
    assert.equal(rejectionNotice({ kind: 'duplicate', existingDocumentId: null }, null).action, null)
  })

  it('falha passageira ao abrir deixa tentar de novo', () => {
    assert.equal(loadFailureNotice('connectivity').action?.kind, 'reload')
    assert.equal(loadFailureNotice('not-found').action?.kind, 'back-to-list')
  })

  it('[136 @CT-101] o aviso do arquivo não é um erro', () => {
    assert.equal(duplicateFileNotice('doc-1').severity, 'warning')
  })
})

describe('identidade da nota lida do arquivo', () => {
  const read = { type: 'NFS-e', documentNumber: '1234', supplierRef: 'supplier-1', series: 'A1' } as const

  it('usa fornecedor, tipo, número e série', () => {
    assert.deepEqual(identityOfReading(read), read)
  })

  it('fornecedor não reconhecido: sem chave de acesso não há o que conferir', () => {
    assert.equal(identityOfReading({ ...read, supplierRef: undefined }), null)
  })

  it('a chave de acesso basta, e só vai completa', () => {
    const accessKey = '3'.repeat(44)
    assert.deepEqual(identityOfReading({ type: 'DANFE', accessKey }), { type: 'DANFE', accessKey })
    assert.equal(identityOfReading({ type: 'DANFE', accessKey: '333' }), null)
  })
})
