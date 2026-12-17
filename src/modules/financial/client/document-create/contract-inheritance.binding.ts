import { useEffect, useRef } from 'react'

import type { DocumentDetail } from '#modules/financial/client/data/model/document.model.ts'

import { categorizationOf, type CategorizationPatch, type ContractLink } from './contract-link.view.ts'

/** Entrada de {@link useContractInheritance}. `apply` precisa ter identidade estável. */
export type ContractInheritance = Readonly<{
  enabled: boolean
  link: ContractLink
  saved: DocumentDetail | null
  apply: (categorization: CategorizationPatch) => void
}>

/**
 * Preenche a categorização com a do contrato, uma vez a cada troca de contrato. O contrato com que o
 * documento foi salvo conta como já aplicado, para não sobrescrever a categorização gravada.
 */
export function useContractInheritance({ enabled, link, saved, apply }: ContractInheritance): void {
  const appliedRef = useRef<string | null>(null)
  const { contract, contractRef } = link

  useEffect(() => {
    appliedRef.current = saved?.contractRef ?? null
  }, [saved])

  useEffect(() => {
    if (!enabled) return
    if (contractRef === undefined) {
      appliedRef.current = null
      return
    }
    if (contract === null || appliedRef.current === contractRef) return
    appliedRef.current = contractRef
    apply(categorizationOf(contract))
  }, [enabled, contract, contractRef, apply])
}
