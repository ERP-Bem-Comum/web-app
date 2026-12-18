import { sumCents } from '#modules/financial/client/data/money.ts'
import type { DraftForm } from '#modules/financial/client/data/model/document-write.model.ts'
import type {
  DocumentDetail,
  PayeeKind,
  RegisteredTaxType,
  RetentionInput,
  RetentionType,
} from '#modules/financial/client/data/model/document.model.ts'

import type { ContractLink } from './contract-link.view.ts'
import {
  ACCESS_KEY_LEN,
  accessKeyDigits,
  buildRegisteredTaxInputs,
  competenciaToIso,
  discountsCents,
  grossCents,
  jurosMultaCents,
  planRefToSubmit,
  retentionTotals,
  type DocumentFormFields,
} from './document-form.view.ts'

/** O que a tela tem na hora de gravar. `saved` é o documento reaberto, ou `null` em documento novo. */
export type DocumentContent = Readonly<{
  fields: DocumentFormFields
  link: ContractLink
  payeeKind: PayeeKind | undefined
  saved: DocumentDetail | null
}>

type TaxLine<Type extends string> = Readonly<{
  type: Type
  baseCents: string
  rateBps: number
  valueCents: string
}>

const TAXES_ON_SCREEN: ReadonlySet<RegisteredTaxType> = new Set<RegisteredTaxType>([
  'CBS',
  'IBS_Municipal',
  'IBS_Estadual',
])

const filled = (text: string): string | undefined => {
  const trimmed = text.trim()
  return trimmed === '' ? undefined : trimmed
}

const positive = (cents: string): string | undefined => (cents === '0' ? undefined : cents)

const retentionsFrom = (fields: DocumentFormFields): readonly RetentionInput[] => {
  const base = grossCents(fields)
  if (base <= 0) return []
  const totals = retentionTotals(fields)
  const byType: readonly (readonly [RetentionType, number])[] = [
    ['ISS', totals.iss],
    ['IRRF', totals.irrf],
    ['INSS', totals.inss],
    ['CSRF', totals.csrf],
  ]
  return byType
    .filter(([, value]) => value > 0)
    .map(([type, value]) => ({
      type,
      baseCents: String(base),
      rateBps: Math.round((value / base) * 10000),
      valueCents: String(value),
    }))
}

/** Imposto cujo valor não mudou volta com a base e a alíquota gravadas, que a tela não mostra. */
const keepUnchanged = <Type extends string>(
  lines: readonly TaxLine<Type>[],
  savedLines: readonly TaxLine<Type>[],
): readonly TaxLine<Type>[] =>
  lines.map(
    (line) =>
      savedLines.find((saved) => saved.type === line.type && saved.valueCents === line.valueCents) ?? line,
  )

const taxesOf = (
  fields: DocumentFormFields,
  saved: DocumentDetail | null,
): Pick<DraftForm, 'retentions' | 'registeredTaxes'> => {
  const retentions = retentionsFrom(fields)
  const registeredTaxes = buildRegisteredTaxInputs(fields)
  if (saved === null) return { retentions, registeredTaxes }
  const keepsGross = saved.grossValueCents === String(grossCents(fields))
  const withoutField =
    fields.type === (saved.type ?? '')
      ? saved.registeredTaxes.filter((tax) => !TAXES_ON_SCREEN.has(tax.type))
      : []
  return {
    retentions: keepsGross ? keepUnchanged(retentions, saved.retentions) : retentions,
    registeredTaxes: [
      ...(keepsGross ? keepUnchanged(registeredTaxes, saved.registeredTaxes) : registeredTaxes),
      ...withoutField,
    ],
  }
}

/**
 * Separa um campo que mostra a soma de dois valores. Sem mudança, voltam os dois como estavam; com
 * mudança, o total digitado vai inteiro no segundo.
 */
const splitTotal = (
  typedCents: number,
  savedFirst: string,
  savedSecond: string,
): readonly [first: string | undefined, second: string | undefined] =>
  String(typedCents) === sumCents(savedFirst, savedSecond)
    ? [positive(savedFirst), positive(savedSecond)]
    : [undefined, positive(String(typedCents))]

const amountsOf = (
  fields: DocumentFormFields,
  saved: DocumentDetail | null,
): Pick<
  DraftForm,
  'grossValueCents' | 'sourceDiscountsCents' | 'discountsCents' | 'penaltyCents' | 'interestCents'
> => {
  const [sourceDiscounts, discounts] = splitTotal(
    discountsCents(fields),
    saved?.sourceDiscountsCents ?? '0',
    saved?.discountsCents ?? '0',
  )
  const [penalty, interest] = splitTotal(
    jurosMultaCents(fields),
    saved?.penaltyCents ?? '0',
    saved?.interestCents ?? '0',
  )
  return {
    grossValueCents: positive(String(grossCents(fields))),
    sourceDiscountsCents: sourceDiscounts,
    discountsCents: discounts,
    penaltyCents: penalty,
    interestCents: interest,
  }
}

const savedPayeeKind = (fields: DocumentFormFields, saved: DocumentDetail | null): PayeeKind | undefined =>
  saved !== null && saved.supplierRef === fields.supplierRef ? (saved.payeeKind ?? undefined) : undefined

/**
 * Monta o formulário inteiro a gravar. O core-api apaga o que não vier, então o que a tela não mostra
 * volta do documento reaberto.
 *
 * @param content - Campos da tela, contrato, favorecido e documento reaberto.
 * @returns O formulário, com os campos vazios ausentes. Chave de acesso incompleta não é enviada, porque
 * o core-api a recusa até em rascunho.
 */
export const draftFormOf = ({ fields, link, payeeKind, saved }: DocumentContent): DraftForm => {
  const accessKey = accessKeyDigits(fields.accessKey)
  return {
    type: fields.type === '' ? undefined : fields.type,
    documentNumber: filled(fields.documentNumber),
    series: filled(fields.series),
    supplierRef: filled(fields.supplierRef),
    payeeKind: payeeKind ?? savedPayeeKind(fields, saved),
    approverRef: filled(fields.approverRef),
    contractRef: link.contractRef,
    programRef: filled(fields.programRef) ?? link.inherited?.programRef ?? undefined,
    budgetPlanRef: planRefToSubmit(fields.planoOrcamentario) ?? link.inherited?.budgetPlanRef ?? undefined,
    costCenterRef: filled(fields.costCenterRef),
    categoryRef: filled(fields.categoryRef),
    subcategoryRef: filled(fields.subcategoryRef),
    contaDebitoRef: filled(fields.contaDebitoRef),
    paymentMethod: fields.paymentMethod === '' ? undefined : fields.paymentMethod,
    paymentDetail: filled(fields.paymentComplement),
    accessKey: accessKey.length === ACCESS_KEY_LEN ? accessKey : undefined,
    competencia: competenciaToIso(fields.competencia) ?? undefined,
    issueDate: filled(fields.issueDate),
    dueDate: filled(fields.dueDate),
    description: filled(fields.description),
    ...amountsOf(fields, saved),
    ...taxesOf(fields, saved),
  }
}
