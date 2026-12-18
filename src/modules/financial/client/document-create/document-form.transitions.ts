import type { DocumentType, PaymentMethod } from '#modules/financial/client/data/model/document.model.ts'

import {
  EMPTY_REFORMA_TRIBUTARIA,
  EMPTY_RETENTIONS,
  competenciaFromIssueDate,
  defaultPaymentMethodFor,
  issAllowedFor,
  reformaTributariaEnabledFor,
  retentionsEnabledFor,
  type DocumentFormFields,
  type RetentionFieldsReais,
} from './document-form.view.ts'

type Fields = DocumentFormFields

const retentionsKeptBy = (
  type: DocumentType | '',
  retentions: RetentionFieldsReais,
): RetentionFieldsReais => {
  if (!retentionsEnabledFor(type)) return EMPTY_RETENTIONS
  return issAllowedFor(type) ? retentions : { ...retentions, iss: '' }
}

const withDefaultPaymentMethod = (fields: Fields): Fields => {
  const paymentMethod = defaultPaymentMethodFor(fields.type)
  return paymentMethod === null ? fields : changePaymentMethod(fields, paymentMethod)
}

/** Troca a forma de pagamento e apaga o complemento da forma anterior. */
export const changePaymentMethod = (fields: Fields, paymentMethod: PaymentMethod | ''): Fields => ({
  ...fields,
  paymentMethod,
  paymentComplement: '',
})

/** Troca o tipo do documento, apaga os tributos que ele não tem e escolhe a forma de pagamento padrão. */
export const changeType = (fields: Fields, type: DocumentType | ''): Fields =>
  withDefaultPaymentMethod({
    ...fields,
    type,
    retentions: retentionsKeptBy(type, fields.retentions),
    reformaTributaria: reformaTributariaEnabledFor(type)
      ? fields.reformaTributaria
      : EMPTY_REFORMA_TRIBUTARIA,
  })

/** Troca o fornecedor e apaga o contrato e o programa do anterior. */
export const changeSupplier = (fields: Fields, supplierRef: string): Fields =>
  supplierRef === fields.supplierRef ? fields : { ...fields, supplierRef, contractRef: '', programRef: '' }

/** Troca o contrato e apaga o programa do anterior. */
export const changeContract = (fields: Fields, contractRef: string): Fields =>
  contractRef === fields.contractRef ? fields : { ...fields, contractRef, programRef: '' }

/** Troca a categoria e apaga a subcategoria da anterior. */
export const changeCategory = (fields: Fields, categoryRef: string): Fields =>
  categoryRef === fields.categoryRef ? fields : { ...fields, categoryRef, subcategoryRef: '' }

/** Troca o centro de custo e apaga a categoria e a subcategoria do anterior. */
export const changeCostCenter = (fields: Fields, costCenterRef: string): Fields =>
  costCenterRef === fields.costCenterRef
    ? fields
    : { ...fields, costCenterRef, categoryRef: '', subcategoryRef: '' }

/** Troca o plano orçamentário e apaga o centro, a categoria e a subcategoria do anterior. */
export const changeBudgetPlan = (fields: Fields, planoOrcamentario: string): Fields =>
  planoOrcamentario === fields.planoOrcamentario
    ? fields
    : { ...fields, planoOrcamentario, costCenterRef: '', categoryRef: '', subcategoryRef: '' }

/** Troca a data de emissão e recalcula a competência. */
export const changeIssueDate = (fields: Fields, issueDate: string): Fields => ({
  ...fields,
  issueDate,
  competencia: competenciaFromIssueDate(issueDate),
})
