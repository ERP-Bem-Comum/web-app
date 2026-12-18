import { centsToReais, sumCents } from '#modules/financial/client/data/money.ts'
import type {
  DocumentDetail,
  RegisteredTaxType,
  RetentionType,
} from '#modules/financial/client/data/model/document.model.ts'

import {
  competenciaFromIso,
  EMPTY_RETENTIONS,
  type DocumentFormFields,
  type RetentionFieldsReais,
} from './document-form.view.ts'

/** Valor zerado fica em branco, como em um documento novo. */
const moneyField = (...cents: readonly string[]): string => {
  const total = sumCents(...cents)
  return total === '0' ? '' : centsToReais(total)
}

const retentionField = (detail: DocumentDetail, type: RetentionType): string => {
  const line = detail.retentions.find((retention) => retention.type === type)
  const child = detail.payables.find((p) => p.kind === 'Child' && p.retentionType === type)
  return moneyField(line?.valueCents ?? child?.valueCents ?? '0')
}

const registeredTaxField = (detail: DocumentDetail, type: RegisteredTaxType): string =>
  moneyField(detail.registeredTaxes.find((tax) => tax.type === type)?.valueCents ?? '0')

/** O core-api guarda só o total da CSRF. Ele volta no campo do PIS, e a soma dos três continua certa. */
const retentionFields = (detail: DocumentDetail): RetentionFieldsReais => ({
  ...EMPTY_RETENTIONS,
  iss: retentionField(detail, 'ISS'),
  irrf: retentionField(detail, 'IRRF'),
  inss: retentionField(detail, 'INSS'),
  pis: retentionField(detail, 'CSRF'),
})

/**
 * Preenche os campos da tela com um documento gravado.
 *
 * @param detail - Documento como o core-api o devolve.
 * @returns Os campos. "Descontos" e "Juros / Multa" somam os dois valores que o core-api guarda separados.
 */
export const hydrateFieldsFromDetail = (detail: DocumentDetail): DocumentFormFields => ({
  type: detail.type ?? '',
  documentNumber: detail.documentNumber ?? '',
  series: detail.series ?? '',
  supplierRef: detail.supplierRef ?? '',
  paymentMethod: detail.paymentMethod ?? '',
  grossValue: detail.grossValueCents !== null ? centsToReais(detail.grossValueCents) : '',
  issueDate: detail.issueDate ?? '',
  competencia: detail.competencia !== null ? competenciaFromIso(detail.competencia) : '',
  dueDate: detail.dueDate ?? '',
  description: detail.description ?? '',
  discounts: moneyField(detail.sourceDiscountsCents, detail.discountsCents),
  jurosMulta: moneyField(detail.penaltyCents, detail.interestCents),
  accessKey: detail.accessKey ?? '',
  paymentComplement: detail.paymentDetail ?? '',
  contractRef: detail.contractRef ?? '',
  programRef: detail.programRef ?? '',
  categoryRef: detail.categoryRef ?? '',
  subcategoryRef: detail.subcategoryRef ?? '',
  costCenterRef: detail.costCenterRef ?? '',
  approverRef: detail.approverRef ?? '',
  contaDebitoRef: detail.contaDebitoRef ?? '',
  centroCusto: '',
  categoria: '',
  planoOrcamentario: detail.budgetPlanRef ?? '',
  retentions: retentionFields(detail),
  reformaTributaria: {
    cbs: registeredTaxField(detail, 'CBS'),
    ibsMunicipal: registeredTaxField(detail, 'IBS_Municipal'),
    ibsEstadual: registeredTaxField(detail, 'IBS_Estadual'),
  },
})
