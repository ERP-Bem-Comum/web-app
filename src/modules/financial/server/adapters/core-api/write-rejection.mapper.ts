import * as z from 'zod'

import type { HttpError } from '#shared/http/http-error.types.ts'
import type { MissingField, WriteRejection } from '#modules/financial/server/domain/document-write.io.ts'

import { domainMessage, isRouteMissing } from './error-message.ts'
import { mapHttpError } from './financial.mappers.ts'

const MISSING_FIELDS = [
  'type',
  'documentNumber',
  'supplierRef',
  'paymentMethod',
  'grossValueCents',
  'dueDate',
  'accessKey',
] as const satisfies readonly MissingField[]

const isMissingField = (name: string): name is MissingField =>
  (MISSING_FIELDS as readonly string[]).includes(name)

const ReasonsSchema = z.object({
  error: z.object({
    conflictReason: z.string().trim().optional(),
    rejectionReason: z.string().trim().optional(),
    existingDocumentId: z.string().trim().optional(),
    missingFields: z.array(z.string().trim()).optional(),
  }),
})

type Reasons = z.infer<typeof ReasonsSchema>['error']

const reasonsOf = (body: unknown): Reasons => {
  const parsed = ReasonsSchema.safeParse(body)
  return parsed.success ? parsed.data.error : {}
}

type Translate = (reasons: Reasons) => WriteRejection

const CONFLICTS: ReadonlyMap<string, Translate> = new Map<string, Translate>([
  ['duplicate', (reasons) => ({ kind: 'duplicate', existingDocumentId: reasons.existingDocumentId ?? null })],
  ['changed-by-other', () => ({ kind: 'changed-by-other' })],
  ['already-submitted', () => ({ kind: 'already-submitted' })],
])

const REFUSALS: ReadonlyMap<string, Translate> = new Map<string, Translate>([
  [
    'incomplete',
    (reasons) => ({
      kind: 'incomplete',
      missingFields: (reasons.missingFields ?? []).filter(isMissingField),
    }),
  ],
  ['debit-account-closed', () => ({ kind: 'debit-account-closed' })],
  ['debit-account-not-found', () => ({ kind: 'debit-account-not-found' })],
])

const STATUS_WITH_MESSAGE: ReadonlySet<number> = new Set([409, 422])

const failureOf = (error: HttpError): WriteRejection => {
  if (isRouteMissing(error)) return { kind: 'failure', error: 'server', message: null }
  const hasMessage = error.kind === 'http' && STATUS_WITH_MESSAGE.has(error.status)
  return {
    kind: 'failure',
    error: mapHttpError(error),
    message: hasMessage ? domainMessage(error) : null,
  }
}

/**
 * Traduz a recusa do core-api ao lançar um documento que ainda não existe.
 *
 * @param error - Erro da chamada.
 * @returns O motivo que o core-api declarou, ou `failure` quando ele não declara nenhum.
 */
export const launchRejection = (error: HttpError): WriteRejection => {
  if (error.kind !== 'http') return failureOf(error)
  const reasons = reasonsOf(error.body)
  const known =
    CONFLICTS.get(reasons.conflictReason ?? '')?.(reasons) ??
    REFUSALS.get(reasons.rejectionReason ?? '')?.(reasons)
  return known ?? failureOf(error)
}

/**
 * Traduz a recusa do core-api ao gravar ou excluir um documento que já existia. Aqui, 404 quer dizer que
 * alguém o excluiu.
 *
 * @param error - Erro da chamada.
 * @returns O motivo da recusa.
 */
export const storedDocumentRejection = (error: HttpError): WriteRejection =>
  error.kind === 'http' && error.status === 404 && !isRouteMissing(error)
    ? { kind: 'deleted' }
    : launchRejection(error)
