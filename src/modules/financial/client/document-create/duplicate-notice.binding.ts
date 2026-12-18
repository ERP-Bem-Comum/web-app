import { useQuery } from '@tanstack/react-query'

import type {
  DocumentIdentity,
  DuplicateNotice,
} from '#modules/financial/client/data/model/document-write.model.ts'
import { financialRepository } from '#modules/financial/client/data/repository/financial.repository.instance.ts'

/**
 * Confere se a nota lida do arquivo já foi lançada. Falha ao conferir não avisa nada: quem recusa a nota
 * repetida é o lançamento.
 *
 * @param identity - Identidade da nota, ou `null` quando o arquivo não a traz.
 * @returns O documento já lançado, ou `null`.
 */
export function useDuplicateNotice(identity: DocumentIdentity | null): DuplicateNotice | null {
  const query = useQuery({
    queryKey: ['financial', 'documents', 'duplicate', identity] as const,
    enabled: identity !== null,
    retry: false,
    queryFn: async (): Promise<DuplicateNotice | null> => {
      if (identity === null) return null
      const found = await financialRepository.findDuplicate(identity)
      return found.ok ? found.value : null
    },
  })
  return identity === null ? null : (query.data ?? null)
}
