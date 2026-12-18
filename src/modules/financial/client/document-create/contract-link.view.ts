import type { DocumentDetail } from '#modules/financial/client/data/model/document.model.ts'

import type { ContractCategoView, DocumentFormFields } from './document-form.view.ts'

/**
 * Contrato do documento. `contract` é `null` enquanto a lista não chega ou quando o contrato saiu dela;
 * `contractRef` continua valendo nos dois casos. `inherited` só existe quando o contrato não é o que já
 * estava salvo, e é dele que vêm programa, plano e categorização.
 */
export type ContractLink = Readonly<{
  contract: ContractCategoView | null
  contractRef: string | undefined
  inherited: ContractCategoView | null
}>

/** Campos da categorização que o contrato preenche. */
export type CategorizationPatch = Readonly<
  Pick<
    DocumentFormFields,
    'programRef' | 'planoOrcamentario' | 'costCenterRef' | 'categoryRef' | 'subcategoryRef'
  >
>

/**
 * Lê a categorização de um contrato.
 *
 * @param contract - Contrato do fornecedor.
 * @returns Os campos da tela, vazios onde o contrato não informa.
 */
export const categorizationOf = (contract: ContractCategoView): CategorizationPatch => ({
  programRef: contract.programRef ?? '',
  planoOrcamentario: contract.budgetPlanRef ?? '',
  costCenterRef: contract.costCenterRef ?? '',
  categoryRef: contract.categoryRef ?? '',
  subcategoryRef: contract.subcategoryRef ?? '',
})

/**
 * Decide qual é o contrato do documento: o escolhido, o que já estava salvo ou, em documento novo e em
 * fornecedor trocado, o primeiro em andamento.
 *
 * @param fields - Campos da tela.
 * @param contracts - Contratos em andamento do fornecedor.
 * @param saved - Documento reaberto, ou `null` em documento novo.
 * @returns O vínculo com o contrato.
 */
export const contractLinkOf = (
  fields: DocumentFormFields,
  contracts: readonly ContractCategoView[],
  saved: DocumentDetail | null,
): ContractLink => {
  const keepsSupplier = saved !== null && fields.supplierRef === (saved.supplierRef ?? '')
  const savedRef = keepsSupplier ? (saved.contractRef ?? '') : ''
  const chosenRef = fields.contractRef !== '' ? fields.contractRef : savedRef
  const contract =
    chosenRef !== ''
      ? (contracts.find((c) => c.ref === chosenRef) ?? null)
      : keepsSupplier
        ? null
        : (contracts[0] ?? null)
  return {
    contract,
    contractRef: contract?.ref ?? (chosenRef === '' ? undefined : chosenRef),
    inherited: contract !== null && contract.ref !== savedRef ? contract : null,
  }
}
