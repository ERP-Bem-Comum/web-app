import type { FinancialError } from '#modules/financial/client/data/repository/financial-error.ts'

import type { CreateDocumentInput, DocumentType } from './document.model.ts'

/** Formulário inteiro de um rascunho. Campo ausente fica vazio no documento gravado. */
export type DraftForm = Readonly<Omit<CreateDocumentInput, 'asDraft' | 'sourceFile'>>

/** Gravação de um rascunho que já existe. `version` é a que o usuário abriu, e não a mais recente. */
export type DraftWriteInput = Readonly<{ id: string; version: number; form: DraftForm }>

/** Campo exigido para concluir um rascunho. */
export type MissingField =
  'type' | 'documentNumber' | 'supplierRef' | 'paymentMethod' | 'grossValueCents' | 'dueDate' | 'accessKey'

/** Por que a gravação de um documento foi recusada. `failure` reúne o que não tem motivo próprio. */
export type WriteRejection =
  | Readonly<{ kind: 'duplicate'; existingDocumentId: string | null }>
  | Readonly<{ kind: 'changed-by-other' }>
  | Readonly<{ kind: 'already-submitted' }>
  | Readonly<{ kind: 'deleted' }>
  | Readonly<{ kind: 'incomplete'; missingFields: readonly MissingField[] }>
  | Readonly<{ kind: 'debit-account-closed' }>
  | Readonly<{ kind: 'debit-account-not-found' }>
  | Readonly<{ kind: 'failure'; error: FinancialError; message: string | null }>

/** O que identifica uma nota: a chave de acesso, ou fornecedor, tipo, número e série. */
export type DocumentIdentity = Readonly<{
  type: DocumentType
  supplierRef?: string
  documentNumber?: string
  series?: string
  accessKey?: string
}>

/** Documento já lançado com a mesma identidade. */
export type DuplicateNotice = Readonly<{ existingDocumentId: string }>
