import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { isMobileTelephone, parseTelephone, toE164, type Telephone } from '#shared/contact/telephone.ts'

import { readScenarioExamples, type ExampleRow } from '../../../scripts/bdd/scenario-examples.ts'

const CONTRACT = join(import.meta.dirname, '..', '..', 'contracts', 'core-api', 'telephone.feature')
const contract = readScenarioExamples(readFileSync(CONTRACT, 'utf8'))

const cell = (row: ExampleRow, column: string): string => {
  const value = row[column]
  assert.ok(value !== undefined, `coluna ausente no contrato: ${column}`)
  return value
}

const telephone = (raw: string): Telephone => {
  const parsed = parseTelephone(raw)
  assert.ok(parsed.ok, raw)
  return parsed.value
}

const assertAccepted = (raw: string, value: string): void => {
  assert.deepEqual(parseTelephone(raw), { ok: true, value })
}

const assertRefused = (raw: string, error: string): void => {
  assert.deepEqual(parseTelephone(raw), { ok: false, error })
}

const assertRowRefused = (row: ExampleRow): void => {
  assertRefused(cell(row, 'entrada'), cell(row, 'erro'))
}

const CHECK_BY_OUTLINE: Readonly<Record<string, (row: ExampleRow) => void>> = {
  'Entrada aceita vira o valor canônico': (row) => {
    assertAccepted(cell(row, 'entrada'), cell(row, 'valor'))
  },
  'Entrada recusada': assertRowRefused,
  'Com duas guardas violadas, vence a primeira da ordem': assertRowRefused,
  'Parse do valor canônico': (row) => {
    const value = telephone(cell(row, 'entrada'))
    assertAccepted(value, value)
  },
  'Parse do toE164': (row) => {
    const value = telephone(cell(row, 'entrada'))
    assertAccepted(toE164(value), value)
  },
  'O comprimento decide a especialização': (row) => {
    assert.equal(String(isMobileTelephone(telephone(cell(row, 'entrada')))), cell(row, 'celular'))
  },
  'Valores derivados': (row) => {
    assert.equal(toE164(telephone(cell(row, 'entrada'))), cell(row, 'e164'))
  },
  'Comparação de dois telefones construídos separadamente': (row) => {
    assert.equal(String(telephone(cell(row, 'a')) === telephone(cell(row, 'b'))), cell(row, 'iguais'))
  },
}

const AREA_CODES = [
  '11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38',
  '41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69',
  '71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99',
].flatMap((line) => line.split(' '))

const CHECK_BY_SCENARIO: Readonly<Record<string, () => void>> = {
  'Espaços nas pontas não fazem parte do valor': () => {
    assertAccepted('  (85) 99999-8888  ', '85999998888')
  },
  'Tab e quebra de linha nas pontas contam como espaço': () => {
    assertAccepted('\t(85) 99999-8888\n', '85999998888')
  },
  'Entrada vazia': () => {
    assertRefused('', 'telephone-empty')
  },
  'Entrada só com espaços': () => {
    assertRefused('   ', 'telephone-empty')
  },
  'Varredura de 00 a 99': () => {
    const candidates = Array.from({ length: 100 }, (_, index) => String(index).padStart(2, '0'))
    for (const areaCode of candidates) {
      const raw = `${areaCode}999998888`
      if (AREA_CODES.includes(areaCode)) assertAccepted(raw, raw)
      else assertRefused(raw, 'telephone-unknown-area-code')
    }
  },
}

/** Cenários sobre a forma do módulo do core, sem efeito no front. */
const CORE_ONLY: readonly string[] = [
  'O parse nunca lança exceção',
  'Celular é um Telephone, e um Telephone só é celular depois do predicado',
  'Celular e fixo não se confundem',
  'O módulo expõe exatamente estas operações',
  'O módulo satisfaz o contrato de objeto de valor',
  'Telephone não nasce fora do parse',
]

describe('Telephone: contrato do core-api', () => {
  it('todo cenário do contrato é verificado aqui ou declarado como exclusivo do core', () => {
    assert.deepEqual(
      [...contract.keys()].sort(),
      [...Object.keys(CHECK_BY_OUTLINE), ...Object.keys(CHECK_BY_SCENARIO), ...CORE_ONLY].sort(),
    )
  })

  for (const [title, check] of Object.entries(CHECK_BY_OUTLINE)) {
    const rows = contract.get(title) ?? []
    it(`${title}: tem exemplos`, () => {
      assert.notEqual(rows.length, 0)
    })
    for (const row of rows) {
      it(`${title}: ${Object.values(row).join(' | ')}`, () => {
        check(row)
      })
    }
  }

  for (const [title, check] of Object.entries(CHECK_BY_SCENARIO)) it(title, check)
})
