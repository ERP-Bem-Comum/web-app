import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'

import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import type { ReconciliationAccount } from '#modules/financial/client/data/model/reconciliation.model.ts'
import { reconciliationRepository } from '#modules/financial/client/data/repository/reconciliation.repository.instance.ts'

const t = createTranslator(ptBR)

/** Conta oferecida em "Pagar da Conta". */
export type AccountOption = Readonly<{ value: string; label: string }>

const isOpen = (account: ReconciliationAccount): boolean => account.status === 'Active'

const labelOf = (account: ReconciliationAccount): string => {
  const label = `${account.alias} · ${account.bankName} · CC ${account.accountNumber}-${account.accountDv}`
  return isOpen(account) ? label : `${label} ${t('financial.create.closedAccount')}`
}

/**
 * Lista as contas-cedente da Conciliação que podem pagar o documento.
 *
 * @param savedRef - Conta já gravada no documento, ou `null`. Ela aparece mesmo encerrada, identificada
 * assim, para a pessoa entender por que precisa trocá-la.
 * @returns As contas ativas e a gravada. Lista vazia enquanto carrega ou quando falha.
 */
export function useAccountOptions(savedRef: string | null): readonly AccountOption[] {
  const select = useCallback(
    (accounts: readonly ReconciliationAccount[]): readonly AccountOption[] =>
      accounts
        .filter((account) => isOpen(account) || account.id === savedRef)
        .map((account) => ({ value: account.id, label: labelOf(account) })),
    [savedRef],
  )
  const query = useQuery({
    queryKey: ['financial', 'cedente-account-options'] as const,
    queryFn: async (): Promise<readonly ReconciliationAccount[]> => {
      const accounts = await reconciliationRepository.listAccounts()
      return accounts.ok ? accounts.value : []
    },
    staleTime: 60_000,
    select,
  })
  return query.data ?? []
}
