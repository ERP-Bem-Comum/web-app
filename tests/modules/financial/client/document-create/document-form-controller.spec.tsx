import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import {
  useDocumentFormController,
  type DocumentFormController,
} from '#modules/financial/client/document-create/document-form.controller.ts'

afterEach(cleanup)

type Form = Readonly<{ current: DocumentFormController }>

type Step = (form: DocumentFormController) => void

const INHERITED = {
  programRef: 'prog-1',
  planoOrcamentario: 'plan-1',
  costCenterRef: 'cc-1',
  categoryRef: 'cat-1',
  subcategoryRef: 'sub-1',
}

const run = (form: Form, ...steps: readonly Step[]): void => {
  for (const step of steps) {
    act(() => {
      step(form.current)
    })
  }
}

const formAfter = (...steps: readonly Step[]): Form => {
  const { result } = renderHook(() => useDocumentFormController())
  run(result, ...steps)
  return result
}

const CATEGORIZED: readonly Step[] = [
  (f) => {
    f.setSupplier('sup-1')
  },
  (f) => {
    f.setContractRef('contract-1')
  },
  (f) => {
    f.setProgramRef('prog-1')
  },
  (f) => {
    f.setText('planoOrcamentario', 'plan-1')
  },
  (f) => {
    f.setCostCenterRef('cc-1')
  },
  (f) => {
    f.setCategoryRef('cat-1')
  },
  (f) => {
    f.setSubcategoryRef('sub-1')
  },
]

describe('herança da categorização do contrato', () => {
  it('preenche a categorização e mantém os demais campos', () => {
    const form = formAfter(
      (f) => {
        f.setText('documentNumber', '0847')
      },
      (f) => {
        f.hydrateCategorization(INHERITED)
      },
    )
    expect(form.current.fields).toMatchObject({ ...INHERITED, documentNumber: '0847' })
  })

  it('aceita a edição feita depois da herança', () => {
    const form = formAfter(
      (f) => {
        f.hydrateCategorization(INHERITED)
      },
      (f) => {
        f.setCostCenterRef('cc-2')
      },
    )
    expect(form.current.fields).toMatchObject({ costCenterRef: 'cc-2', categoryRef: '', subcategoryRef: '' })
  })

  it('mantém a identidade do comando entre renders', () => {
    const { result, rerender } = renderHook(() => useDocumentFormController())
    const first = result.current.hydrateCategorization
    rerender()
    expect(result.current.hydrateCategorization).toBe(first)
  })
})

describe('reescolher o mesmo valor não apaga nada', () => {
  it.each<readonly [string, Step]>([
    [
      'fornecedor',
      (f) => {
        f.setSupplier('sup-1')
      },
    ],
    [
      'contrato',
      (f) => {
        f.setContractRef('contract-1')
      },
    ],
    [
      'plano',
      (f) => {
        f.setText('planoOrcamentario', 'plan-1')
      },
    ],
    [
      'centro',
      (f) => {
        f.setCostCenterRef('cc-1')
      },
    ],
    [
      'categoria',
      (f) => {
        f.setCategoryRef('cat-1')
      },
    ],
  ])('%s', (_field, rechoose) => {
    const form = formAfter(...CATEGORIZED)
    const before = form.current.fields
    run(form, rechoose)
    expect(form.current.fields).toEqual(before)
  })
})

describe('trocar um valor apaga o que dependia dele', () => {
  it('fornecedor apaga contrato e programa e mantém a categorização', () => {
    const form = formAfter(...CATEGORIZED, (f) => {
      f.setSupplier('sup-2')
    })
    expect(form.current.fields).toMatchObject({
      supplierRef: 'sup-2',
      contractRef: '',
      programRef: '',
      planoOrcamentario: 'plan-1',
      subcategoryRef: 'sub-1',
    })
  })

  it('contrato apaga o programa e mantém a categorização', () => {
    const form = formAfter(...CATEGORIZED, (f) => {
      f.setContractRef('contract-2')
    })
    expect(form.current.fields).toMatchObject({
      contractRef: 'contract-2',
      programRef: '',
      subcategoryRef: 'sub-1',
    })
  })

  it('plano apaga centro, categoria e subcategoria e mantém o programa', () => {
    const form = formAfter(...CATEGORIZED, (f) => {
      f.setText('planoOrcamentario', 'plan-2')
    })
    expect(form.current.fields).toMatchObject({
      planoOrcamentario: 'plan-2',
      programRef: 'prog-1',
      costCenterRef: '',
      categoryRef: '',
      subcategoryRef: '',
    })
  })

  it('centro apaga categoria e subcategoria', () => {
    const form = formAfter(...CATEGORIZED, (f) => {
      f.setCostCenterRef('cc-2')
    })
    expect(form.current.fields).toMatchObject({ costCenterRef: 'cc-2', categoryRef: '', subcategoryRef: '' })
  })

  it('categoria apaga a subcategoria e mantém o centro', () => {
    const form = formAfter(...CATEGORIZED, (f) => {
      f.setCategoryRef('cat-2')
    })
    expect(form.current.fields).toMatchObject({
      costCenterRef: 'cc-1',
      categoryRef: 'cat-2',
      subcategoryRef: '',
    })
  })
})

describe('contrato herdado sem todos os níveis da categorização', () => {
  it('trocar o plano apaga a categoria mesmo sem centro', () => {
    const form = formAfter(
      (f) => {
        f.hydrateCategorization({ ...INHERITED, costCenterRef: '' })
      },
      (f) => {
        f.setText('planoOrcamentario', 'plan-2')
      },
    )
    expect(form.current.fields).toMatchObject({ costCenterRef: '', categoryRef: '', subcategoryRef: '' })
  })

  it('trocar o centro apaga a subcategoria mesmo sem categoria', () => {
    const form = formAfter(
      (f) => {
        f.hydrateCategorization({ ...INHERITED, categoryRef: '' })
      },
      (f) => {
        f.setCostCenterRef('cc-2')
      },
    )
    expect(form.current.fields).toMatchObject({ costCenterRef: 'cc-2', categoryRef: '', subcategoryRef: '' })
  })
})

describe('tipo do documento', () => {
  const TAXED: readonly Step[] = [
    (f) => {
      f.setType('NFS-e')
    },
    (f) => {
      f.setRetention('iss', '10,00')
    },
    (f) => {
      f.setRetention('irrf', '20,00')
    },
    (f) => {
      f.setReformaTributaria('cbs', '30,00')
    },
  ]

  it('RPA mantém as retenções, com o ISS, e a reforma tributária', () => {
    const form = formAfter(...TAXED, (f) => {
      f.setType('RPA')
    })
    expect(form.current.fields.retentions).toMatchObject({ iss: '10,00', irrf: '20,00' })
    expect(form.current.fields.reformaTributaria.cbs).toBe('30,00')
  })

  it('tipo sem retenção apaga as retenções e a reforma tributária', () => {
    const form = formAfter(...TAXED, (f) => {
      f.setType('Recibo')
    })
    expect(Object.values(form.current.fields.retentions).join('')).toBe('')
    expect(Object.values(form.current.fields.reformaTributaria).join('')).toBe('')
  })

  const PAID_BY_PIX: readonly Step[] = [
    (f) => {
      f.setPaymentMethod('PIX')
    },
    (f) => {
      f.setText('paymentComplement', 'chave')
    },
  ]

  it.each([
    ['Boleto', 'Boleto'],
    ['Fatura', 'Boleto'],
    ['Imposto', 'GuiaRecolhimento'],
  ] as const)('%s escolhe a forma de pagamento %s e apaga o complemento', (type, paymentMethod) => {
    const form = formAfter(...PAID_BY_PIX, (f) => {
      f.setType(type)
    })
    expect(form.current.fields).toMatchObject({ type, paymentMethod, paymentComplement: '' })
  })

  it('tipo sem forma padrão mantém a forma de pagamento e o complemento', () => {
    const form = formAfter(...PAID_BY_PIX, (f) => {
      f.setType('Recibo')
    })
    expect(form.current.fields).toMatchObject({ paymentMethod: 'PIX', paymentComplement: 'chave' })
  })
})

describe('campos derivados', () => {
  it('trocar a forma de pagamento apaga o complemento', () => {
    const form = formAfter(
      (f) => {
        f.setText('paymentComplement', 'linha digitável')
      },
      (f) => {
        f.setPaymentMethod('PIX')
      },
    )
    expect(form.current.fields).toMatchObject({ paymentMethod: 'PIX', paymentComplement: '' })
  })

  it('a competência acompanha a emissão', () => {
    const form = formAfter((f) => {
      f.setText('issueDate', '2026-12-17')
    })
    expect(form.current.fields).toMatchObject({ issueDate: '2026-12-17', competencia: '12/2026' })
  })

  it('apagar a emissão apaga a competência', () => {
    const form = formAfter(
      (f) => {
        f.setText('issueDate', '2026-12-17')
      },
      (f) => {
        f.setText('issueDate', '')
      },
    )
    expect(form.current.fields).toMatchObject({ issueDate: '', competencia: '' })
  })
})
