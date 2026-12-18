/**
 * Cliente HTTP do core-api para Suppliers — chama `/api/v1/suppliers/*`. NUNCA lança (tudo é Result).
 * Server-only (adapters). Anti-corruption layer: paginação legada, `active` boolean, create 201+Location,
 * deactivate/reactivate/PUT SEM body (200 vazio → refetch do detalhe). Shape confirmado contra
 * `supplier-schemas.ts`. Documento (CPF ou CNPJ, #1022) normalizado — sem máscara — antes de enviar.
 */
import { ok, err, isErr, type Result } from '#shared/primitives/result.ts'
import type { HttpError } from '#shared/http/http-error.types.ts'
import { parseErrorEnvelope } from '#shared/http/error-envelope.ts'
import { resultFetch } from '#external/core-api/result-fetch.ts'
import { normalizeCnpj } from '#shared/document/cnpj.ts'
import type { PartnersError } from '#modules/partners/server/domain/errors/partners.errors.ts'
import type { SupplierClient } from '#modules/partners/server/application/supplier/supplier.use-cases.ts'
import type {
  ListSuppliersInput,
  SupplierListResponse,
  SupplierListItem,
  SupplierDetail,
  CreateSupplierInput,
} from '#modules/partners/server/domain/supplier/supplier.io.ts'
import type {
  ActivationStatus,
  PersonType,
  ServiceRating,
} from '#modules/partners/server/domain/supplier/supplier.types.ts'
import {
  CoreApiSupplierListSchema,
  CoreApiSupplierDetailSchema,
  CoreApiServiceCategoriesSchema,
  type CoreApiSupplierItem,
} from './supplier.schema.ts'

/** Códigos de erro do core-api e o erro de parceiros correspondente. */
export const SLUG_TO_ERROR: Partial<Record<string, PartnersError>> = {
  unauthorized: 'unauthorized',
  forbidden: 'forbidden',
  'invalid-pix-key': 'invalid-pix-key',
  'invalid-service-category': 'invalid-service-category',
  /** Documento que não é CPF nem CNPJ válido (422, #1022). */
  'invalid-supplier-document': 'invalid-supplier-document',
  'register-supplier-document-duplicate': 'supplier-document-duplicate',
  'edit-supplier-document-duplicate': 'supplier-document-duplicate',
  'supplier-document-duplicate': 'supplier-document-duplicate',
  'supplier-corporate-name-not-allowed-for-pf': 'validation',
  'supplier-fantasy-name-not-allowed-for-pf': 'validation',
  'invalid-service-rating': 'validation',
}

/** Níveis de avaliação (§1.6). */
const SERVICE_RATINGS = ['RUIM', 'REGULAR', 'BOM', 'OTIMO'] as const
export const parseServiceRating = (raw: string | null | undefined): ServiceRating | null =>
  raw != null && (SERVICE_RATINGS as readonly string[]).includes(raw) ? (raw as ServiceRating) : null

const statusToError = (status: number, slug: string | undefined): PartnersError => {
  const bySlug = slug === undefined ? undefined : SLUG_TO_ERROR[slug]
  if (bySlug !== undefined) return bySlug
  if (status === 404) return 'not-found'
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 409) return 'conflict'
  if (status === 400 || status === 422) return 'validation'
  return 'server'
}

const mapHttpError = (e: HttpError): PartnersError => {
  switch (e.kind) {
    case 'http':
      return statusToError(e.status, parseErrorEnvelope(e.body)?.error.code)
    case 'network':
    case 'timeout':
      return 'connectivity'
    case 'parse':
    case 'aborted':
      return 'server'
    default: {
      const exhaustive: never = e
      return exhaustive
    }
  }
}

const mapResponseError = async (response: Response): Promise<PartnersError> => {
  const text = await response.text().catch(() => '')
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    body = null
  }
  return statusToError(response.status, parseErrorEnvelope(body)?.error.code)
}

const activationFromApi = (active: boolean): ActivationStatus => (active ? 'active' : 'inactive')

/** Sem `personType`, de um core-api anterior à #1022, o tipo sai do documento: 11 dígitos é CPF. */
const personTypeOf = (document: string): PersonType => (/^\d{11}$/.test(document) ? 'PF' : 'PJ')

const itemToModel = (s: CoreApiSupplierItem): SupplierListItem => {
  const document = s.document ?? s.cnpj ?? ''
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    document,
    personType: s.personType ?? personTypeOf(document),
    corporateName: s.corporateName === '' ? null : s.corporateName,
    fantasyName: s.fantasyName === '' ? null : s.fantasyName,
    serviceCategory: s.serviceCategory,
    activation: activationFromApi(s.active),
    contractCount: s.contractCount,
    pixKeyNeedsCorrection: s.pixKey?.needsCorrection ?? false,
  }
}

/** Converte o detalhe do core-api no Model. Avaliação desconhecida vira `null`. */
export const detailToModel = (raw: unknown): Result<SupplierDetail, PartnersError> => {
  const parsed = CoreApiSupplierDetailSchema.safeParse(raw)
  if (!parsed.success) return err('server')
  const s = parsed.data
  return ok({
    ...itemToModel(s),
    bankAccount: s.bankAccount,
    pixKey: s.pixKey,
    serviceRating: parseServiceRating(s.serviceRating),
    ratingComment: s.ratingComment ?? null,
  })
}

const listToModel = (raw: unknown): Result<SupplierListResponse, PartnersError> => {
  const parsed = CoreApiSupplierListSchema.safeParse(raw)
  if (!parsed.success) return err('server')
  const m = parsed.data.meta
  return ok({
    items: parsed.data.items.map(itemToModel),
    meta: { page: m.currentPage, limit: m.itemsPerPage, total: m.totalItems },
  })
}

const buildListQuery = (input: ListSuppliersInput): string => {
  const p = new URLSearchParams()
  p.set('page', String(input.page))
  p.set('limit', String(input.limit))
  p.set('order', input.order)
  if (input.search !== undefined && input.search !== '') p.set('search', input.search)
  if (input.active !== undefined) p.set('active', input.active ? '1' : '0')
  for (const c of input.categories ?? []) p.append('categories', c)
  return p.toString()
}

/**
 * Corpo de escrita do fornecedor, com o documento sem máscara e `null` nos nomes da empresa na pessoa
 * física.
 *
 * Temporário (#1022): o documento vai em `document` e no alias `cnpj`, com o mesmo valor. O core-api
 * anterior à #1025 só lê `cnpj` e recusaria o corpo sem ele. Remover o `cnpj` quando o core-api retirar o
 * alias.
 */
export const toWriteBody = (input: CreateSupplierInput): Record<string, unknown> => {
  const document = normalizeCnpj(input.document)
  return {
    name: input.name,
    email: input.email,
    document,
    cnpj: document,
    corporateName: input.corporateName,
    fantasyName: input.fantasyName,
    serviceCategory: input.serviceCategory,
    bankAccount: input.bankAccount,
    pixKey: input.pixKey,
    serviceRating: input.serviceRating,
    ratingComment: input.ratingComment,
  }
}

export const createCoreApiSuppliersClient = (baseUrl: string): SupplierClient => {
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

  const fetchDetailById = async (
    id: string,
    token: string,
  ): Promise<Result<SupplierDetail, PartnersError>> => {
    const r = await resultFetch<unknown>(`${baseUrl}/suppliers/${id}`, {
      method: 'GET',
      headers: auth(token),
    })
    if (isErr(r)) return err(mapHttpError(r.error))
    return detailToModel(r.value)
  }

  return {
    list: async (input, token) => {
      const r = await resultFetch<unknown>(`${baseUrl}/suppliers?${buildListQuery(input)}`, {
        method: 'GET',
        headers: auth(token),
      })
      if (isErr(r)) return err(mapHttpError(r.error))
      return listToModel(r.value)
    },

    getById: fetchDetailById,

    /**
     * O core-api responde 201 com `Location` e corpo vazio; o `resultFetch` descarta os cabeçalhos, por
     * isso o `fetch` nativo e a releitura do detalhe.
     */
    create: async (input, token) => {
      let response: Response
      try {
        response = await globalThis.fetch(`${baseUrl}/suppliers`, {
          method: 'POST',
          headers: { ...auth(token), 'Content-Type': 'application/json' },
          body: JSON.stringify(toWriteBody(input)),
          signal: AbortSignal.timeout(10_000),
        })
      } catch {
        return err('connectivity')
      }
      if (!response.ok) return err(await mapResponseError(response))
      const id = response.headers.get('location')?.split('/').pop()
      if (id === undefined || id === '') return err('server')
      return fetchDetailById(id, token)
    },

    /** O core-api responde 200 com corpo vazio; o detalhe é relido. */
    update: async (input, token) => {
      const { id } = input
      const r = await resultFetch<unknown>(`${baseUrl}/suppliers/${id}`, {
        method: 'PUT',
        body: toWriteBody(input),
        headers: auth(token),
      })
      if (isErr(r)) return err(mapHttpError(r.error))
      return fetchDetailById(id, token)
    },

    /** Vai sem corpo; o core-api responde 200 vazio e o detalhe é relido. */
    deactivate: async (id, token) => {
      const r = await resultFetch<unknown>(`${baseUrl}/suppliers/${id}/deactivate`, {
        method: 'POST',
        headers: auth(token),
      })
      if (isErr(r)) return err(mapHttpError(r.error))
      return fetchDetailById(id, token)
    },

    reactivate: async (id, token) => {
      const r = await resultFetch<unknown>(`${baseUrl}/suppliers/${id}/reactivate`, {
        method: 'POST',
        headers: auth(token),
      })
      if (isErr(r)) return err(mapHttpError(r.error))
      return fetchDetailById(id, token)
    },

    listServiceCategories: async (token) => {
      const r = await resultFetch<unknown>(`${baseUrl}/suppliers/service-categories`, {
        method: 'GET',
        headers: auth(token),
      })
      if (isErr(r)) return err(mapHttpError(r.error))
      const parsed = CoreApiServiceCategoriesSchema.safeParse(r.value)
      return parsed.success ? ok(parsed.data) : err('server')
    },
  }
}
