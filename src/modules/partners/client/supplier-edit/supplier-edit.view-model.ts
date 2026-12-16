/**
 * ViewModel da edição — AGNÓSTICO (puro). Deriva o estado de carregamento e mapeia o detalhe
 * carregado para os valores iniciais do formulário.
 */
import { isOk, type Result } from '#shared/primitives/result.ts'
import { partnersErrorTag } from '#modules/partners/client/data/helpers/partners-error-tag.ts'
import {
  registrationIssues,
  type RegistrationIssue,
} from '#modules/partners/client/domain/registration-issues.ts'
import type { PartnersError } from '#modules/partners/client/data/repository/supplier.repository.ts'
import type {
  SupplierDetail,
  SupplierFormValues,
} from '#modules/partners/client/data/model/supplier.model.ts'

export type SupplierEditState =
  | Readonly<{ status: 'loading' }>
  | Readonly<{ status: 'error'; errorTag: string }>
  | Readonly<{ status: 'ready'; initial: SupplierFormValues; issues: readonly RegistrationIssue[] }>

export function detailToFormValues(s: SupplierDetail): SupplierFormValues {
  return {
    personType: s.personType,
    name: s.name,
    corporateName: s.corporateName,
    fantasyName: s.fantasyName,
    email: s.email,
    document: s.document,
    serviceCategory: s.serviceCategory,
    bankAccount: s.bankAccount,
    pixKey: s.pixKey,
    serviceRating: s.serviceRating,
    ratingComment: s.ratingComment,
  }
}

export function deriveEditState(result: Result<SupplierDetail, PartnersError>): SupplierEditState {
  return isOk(result)
    ? { status: 'ready', initial: detailToFormValues(result.value), issues: registrationIssues(result.value) }
    : { status: 'error', errorTag: partnersErrorTag(result.error) }
}
