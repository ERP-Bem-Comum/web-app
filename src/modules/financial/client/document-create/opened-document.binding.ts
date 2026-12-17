import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import { err, type Result } from '#shared/primitives/result.ts'
import type { DocumentDetail } from '#modules/financial/client/data/model/document.model.ts'
import type { FinancialError } from '#modules/financial/client/data/repository/financial-error.ts'
import { financialRepository } from '#modules/financial/client/data/repository/financial.repository.instance.ts'

import type { DocumentFormFields } from './document-form.view.ts'
import { hydrateFieldsFromDetail } from './document-hydration.view.ts'

/** Documento aberto na tela. `initialFields` só muda quando outra versão é carregada. */
export type OpenedDocument = Readonly<{
  detail: DocumentDetail | null
  initialFields: DocumentFormFields | null
  loadError: FinancialError | null
  reload: () => Promise<void>
}>

/**
 * Carrega o documento a editar e o mantém na versão em que foi aberto. O cache não é compartilhado nem
 * atualizado sozinho: uma versão nova com os campos antigos na tela apagaria, sem aviso, o que outra pessoa
 * gravou.
 *
 * @param id - Documento a abrir, ou `undefined` em documento novo.
 * @returns O documento, a falha ao carregar e o comando de carregar a versão atual.
 */
export function useOpenedDocument(id: string | undefined): OpenedDocument {
  const query = useQuery({
    queryKey: ['financial', 'documents', 'opened', id ?? null] as const,
    enabled: id !== undefined,
    staleTime: Infinity,
    gcTime: 0,
    queryFn: (): Promise<Result<DocumentDetail, FinancialError>> =>
      id === undefined ? Promise.resolve(err('not-found')) : financialRepository.getById(id),
  })

  const loaded = query.data
  const detail = loaded?.ok === true ? loaded.value : null
  const initialFields = useMemo(() => (detail === null ? null : hydrateFieldsFromDetail(detail)), [detail])
  const refused = loaded?.ok === false ? loaded.error : null

  return {
    detail,
    initialFields,
    loadError: query.isError ? 'server' : refused,
    reload: async () => {
      await query.refetch()
    },
  }
}
