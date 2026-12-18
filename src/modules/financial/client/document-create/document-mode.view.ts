import type { DocumentDetail } from '#modules/financial/client/data/model/document.model.ts'

import {
  isApprovedEditable,
  methodChangedAfterApproval,
  type ApprovedEditContext,
} from './document-form.view.ts'

/**
 * O que a tela deixa fazer. `create` é documento novo; `draft`, rascunho reaberto; `edit`, documento Aberto
 * com parte dos campos travada; `approved`, documento Aprovado ainda não transmitido nem pago; `view`, só
 * consulta.
 */
export type DocumentMode = 'create' | 'draft' | 'edit' | 'approved' | 'view'

/**
 * Escolhe o modo da tela.
 *
 * @param isExisting - A tela foi aberta com o endereço de um documento.
 * @param detail - O documento, ou `null` enquanto ele não chega.
 * @returns O modo. Sem o documento, um endereço existente fica em consulta.
 */
export const documentModeOf = (isExisting: boolean, detail: DocumentDetail | null): DocumentMode => {
  if (!isExisting) return 'create'
  if (detail === null) return 'view'
  if (detail.status === 'Rascunho') return 'draft'
  if (detail.status === 'Aberto') return 'edit'
  return isApprovedEditable(detail) ? 'approved' : 'view'
}

/**
 * Reúne o que decide as travas de um documento Aprovado.
 *
 * @param detail - Documento Aprovado.
 * @returns Forma e complemento originais, e se a forma já foi trocada depois da aprovação.
 */
export const approvedContextOf = (detail: DocumentDetail): ApprovedEditContext => ({
  originalMethod: detail.paymentMethod,
  originalDetail: detail.paymentDetail,
  methodAlreadyChanged: methodChangedAfterApproval(detail),
})
