import { useCallback, useReducer, useState } from 'react'

import type { DocumentType, PaymentMethod } from '#modules/financial/client/data/model/document.model.ts'
import type { CategorizationPatch } from './contract-link.view.ts'
import {
  changeBudgetPlan,
  changeCategory,
  changeContract,
  changeCostCenter,
  changeIssueDate,
  changePaymentMethod,
  changeSupplier,
  changeType,
} from './document-form.transitions.ts'
import {
  EMPTY_RETENTIONS,
  EMPTY_REFORMA_TRIBUTARIA,
  applyReadingPatch,
  type DocumentFormFields,
  type DocumentReadingPatch,
  type RetentionFieldsReais,
  type ReformaTributariaFieldsReais,
} from './document-form.view.ts'

const EMPTY_FIELDS: DocumentFormFields = {
  type: '',
  documentNumber: '',
  series: '',
  supplierRef: '',
  paymentMethod: '',
  grossValue: '',
  issueDate: '',
  competencia: '',
  dueDate: '',
  description: '',
  discounts: '',
  jurosMulta: '',
  accessKey: '',
  paymentComplement: '',
  contractRef: '',
  programRef: '',
  categoryRef: '',
  subcategoryRef: '',
  costCenterRef: '',
  approverRef: '',
  contaDebitoRef: '',
  centroCusto: '',
  categoria: '',
  planoOrcamentario: '',
  retentions: EMPTY_RETENTIONS,
  reformaTributaria: EMPTY_REFORMA_TRIBUTARIA,
}

type TextKey =
  | 'documentNumber'
  | 'series'
  | 'grossValue'
  | 'issueDate'
  | 'competencia'
  | 'dueDate'
  | 'description'
  | 'discounts'
  | 'jurosMulta'
  | 'accessKey'
  | 'paymentComplement'
  | 'centroCusto'
  | 'categoria'
  | 'planoOrcamentario'

type FormAction =
  | Readonly<{ kind: 'setType'; value: DocumentType | '' }>
  | Readonly<{ kind: 'setPaymentMethod'; value: PaymentMethod | '' }>
  | Readonly<{ kind: 'setSupplier'; ref: string }>
  | Readonly<{ kind: 'setContractRef'; value: string }>
  | Readonly<{ kind: 'setProgramRef'; value: string }>
  | Readonly<{ kind: 'setCategoryRef'; value: string }>
  | Readonly<{ kind: 'setSubcategoryRef'; value: string }>
  | Readonly<{ kind: 'setCostCenterRef'; value: string }>
  | Readonly<{ kind: 'setApproverRef'; value: string }>
  | Readonly<{ kind: 'setContaDebitoRef'; value: string }>
  | Readonly<{ kind: 'setText'; key: TextKey; value: string }>
  | Readonly<{ kind: 'setRetention'; key: keyof RetentionFieldsReais; value: string }>
  | Readonly<{ kind: 'setReformaTributaria'; key: keyof ReformaTributariaFieldsReais; value: string }>
  | Readonly<{ kind: 'applyReading'; patch: DocumentReadingPatch }>
  | Readonly<{ kind: 'hydrate'; fields: DocumentFormFields }>
  | Readonly<{ kind: 'hydrateCategorization'; patch: CategorizationPatch }>
  | Readonly<{ kind: 'reset' }>

const changeText = (fields: DocumentFormFields, key: TextKey, value: string): DocumentFormFields => {
  if (key === 'issueDate') return changeIssueDate(fields, value)
  if (key === 'planoOrcamentario') return changeBudgetPlan(fields, value)
  return { ...fields, [key]: value }
}

const reducer = (state: DocumentFormFields, action: FormAction): DocumentFormFields => {
  switch (action.kind) {
    case 'setType':
      return changeType(state, action.value)
    case 'setPaymentMethod':
      return changePaymentMethod(state, action.value)
    case 'setSupplier':
      return changeSupplier(state, action.ref)
    case 'setContractRef':
      return changeContract(state, action.value)
    case 'setProgramRef':
      return { ...state, programRef: action.value }
    case 'setCategoryRef':
      return changeCategory(state, action.value)
    case 'setSubcategoryRef':
      return { ...state, subcategoryRef: action.value }
    case 'setCostCenterRef':
      return changeCostCenter(state, action.value)
    case 'setApproverRef':
      return { ...state, approverRef: action.value }
    case 'setContaDebitoRef':
      return { ...state, contaDebitoRef: action.value }
    case 'setText':
      return changeText(state, action.key, action.value)
    case 'setRetention':
      return { ...state, retentions: { ...state.retentions, [action.key]: action.value } }
    case 'setReformaTributaria':
      return {
        ...state,
        reformaTributaria: { ...state.reformaTributaria, [action.key]: action.value },
      }
    case 'applyReading':
      return applyReadingPatch(state, action.patch)
    case 'hydrate':
      return action.fields
    case 'hydrateCategorization':
      return {
        ...state,
        programRef: action.patch.programRef,
        planoOrcamentario: action.patch.planoOrcamentario,
        costCenterRef: action.patch.costCenterRef,
        categoryRef: action.patch.categoryRef,
        subcategoryRef: action.patch.subcategoryRef,
      }
    case 'reset':
      return EMPTY_FIELDS
    default: {
      const _exhaustive: never = action
      return _exhaustive
    }
  }
}

export type DocumentFormController = Readonly<{
  fields: DocumentFormFields
  setType: (value: DocumentType | '') => void
  setPaymentMethod: (value: PaymentMethod | '') => void
  setSupplier: (ref: string) => void
  setContractRef: (value: string) => void
  setProgramRef: (value: string) => void
  setCategoryRef: (value: string) => void
  setSubcategoryRef: (value: string) => void
  setCostCenterRef: (value: string) => void
  setApproverRef: (value: string) => void
  setContaDebitoRef: (value: string) => void
  setText: (key: TextKey, value: string) => void
  setRetention: (key: keyof RetentionFieldsReais, value: string) => void
  setReformaTributaria: (key: keyof ReformaTributariaFieldsReais, value: string) => void
  /** Preenche só a categorização; a identidade não muda entre renders. */
  hydrateCategorization: (patch: CategorizationPatch) => void
  reset: () => void
  typeModalOpen: boolean
  openTypeModal: () => void
  closeTypeModal: () => void
  payModalOpen: boolean
  openPayModal: () => void
  closePayModal: () => void
  contractPickerOpen: boolean
  toggleContractPicker: () => void
  closeContractPicker: () => void
}>

/**
 * Guarda os campos da tela e aplica os iniciais no mesmo render em que chegam.
 * @param initial - Campos do documento aberto. Outro objeto, de outra versão, substitui tudo na tela.
 * @param reading - Campos lidos do arquivo, aplicados uma vez por leitura, por cima dos iniciais.
 * @returns Os campos e os comandos que os alteram.
 */
export function useDocumentFormController(
  initial?: DocumentFormFields | null,
  reading?: DocumentReadingPatch | null,
): DocumentFormController {
  const [fields, dispatch] = useReducer(reducer, EMPTY_FIELDS)
  const [typeModalOpen, setTypeModalOpen] = useState(false)
  const [payModalOpen, setPayModalOpen] = useState(false)
  const [contractPickerOpen, setContractPickerOpen] = useState(false)
  const [source, setSource] = useState<DocumentFormFields | null>(null)
  const [appliedReading, setAppliedReading] = useState<DocumentReadingPatch | null>(null)
  const current = reading ?? null
  if (initial != null && initial !== source) {
    setSource(initial)
    setAppliedReading(current)
    dispatch({ kind: 'hydrate', fields: current === null ? initial : applyReadingPatch(initial, current) })
  } else if (current !== null && current !== appliedReading) {
    setAppliedReading(current)
    dispatch({ kind: 'applyReading', patch: current })
  }
  const hydrateCategorization = useCallback((patch: CategorizationPatch) => {
    dispatch({ kind: 'hydrateCategorization', patch })
  }, [])
  return {
    fields,
    hydrateCategorization,
    setType: (value) => {
      dispatch({ kind: 'setType', value })
    },
    setPaymentMethod: (value) => {
      dispatch({ kind: 'setPaymentMethod', value })
    },
    setSupplier: (ref) => {
      dispatch({ kind: 'setSupplier', ref })
    },
    setContractRef: (value) => {
      dispatch({ kind: 'setContractRef', value })
    },
    setProgramRef: (value) => {
      dispatch({ kind: 'setProgramRef', value })
    },
    setCategoryRef: (value) => {
      dispatch({ kind: 'setCategoryRef', value })
    },
    setSubcategoryRef: (value) => {
      dispatch({ kind: 'setSubcategoryRef', value })
    },
    setCostCenterRef: (value) => {
      dispatch({ kind: 'setCostCenterRef', value })
    },
    setApproverRef: (value) => {
      dispatch({ kind: 'setApproverRef', value })
    },
    setContaDebitoRef: (value) => {
      dispatch({ kind: 'setContaDebitoRef', value })
    },
    setText: (key, value) => {
      dispatch({ kind: 'setText', key, value })
    },
    setRetention: (key, value) => {
      dispatch({ kind: 'setRetention', key, value })
    },
    setReformaTributaria: (key, value) => {
      dispatch({ kind: 'setReformaTributaria', key, value })
    },
    reset: () => {
      dispatch({ kind: 'reset' })
    },
    typeModalOpen,
    openTypeModal: () => {
      setTypeModalOpen(true)
    },
    closeTypeModal: () => {
      setTypeModalOpen(false)
    },
    payModalOpen,
    openPayModal: () => {
      setPayModalOpen(true)
    },
    closePayModal: () => {
      setPayModalOpen(false)
    },
    contractPickerOpen,
    toggleContractPicker: () => {
      setContractPickerOpen((v) => !v)
    },
    closeContractPicker: () => {
      setContractPickerOpen(false)
    },
  }
}
