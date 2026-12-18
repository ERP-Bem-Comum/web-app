import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import { maskTelephone, unmaskTelephone } from '#shared/contact/telephone-input.ts'
import { parseTelephone } from '#shared/contact/telephone.ts'

const PASTED: readonly Readonly<{ pasted: string; shown: string; value: string }>[] = [
  { pasted: '+55 (85) 99999-9999', shown: '(85) 99999-9999', value: '85999999999' },
  { pasted: '5585999999999', shown: '(85) 99999-9999', value: '85999999999' },
  { pasted: '558532221111', shown: '(85) 3222-1111', value: '8532221111' },
  { pasted: '(55) 99999-9999', shown: '(55) 99999-9999', value: '55999999999' },
  { pasted: '+55 55 99999-9999', shown: '(55) 99999-9999', value: '55999999999' },
  { pasted: '+1 415 555 0100', shown: '+14155550100', value: '+14155550100' },
]

const TYPED_WITH_COUNTRY_CODE: readonly Readonly<{ typed: string; shown: string; value: string }>[] = [
  { typed: '5585999887766', shown: '(85) 99988-7766', value: '85999887766' },
  { typed: '558532221111', shown: '(85) 3222-1111', value: '8532221111' },
  { typed: '5555996123456', shown: '(55) 99612-3456', value: '55996123456' },
]

/** Digita um caractere por vez, como o campo controlado faz. */
const typeInto = (initial: string, keys: string): string =>
  Array.from(keys).reduce((value, key) => unmaskTelephone(maskTelephone(value) + key), initial)

describe('máscara de telefone', () => {
  for (const { pasted, shown, value } of PASTED) {
    it(`[135 @CT-204] colar ${pasted} mostra ${shown}`, () => {
      assert.equal(unmaskTelephone(pasted), value)
      assert.equal(maskTelephone(value), shown)
      assert.equal(maskTelephone(pasted), shown)
    })
  }

  it('[135 @CT-205] dígito a mais em telefone do DDD 55 aparece e é recusado', () => {
    const value = typeInto('55996123456', '7')

    assert.equal(maskTelephone(value), '(55) 99612-34567')
    assert.deepEqual(parseTelephone(value), { ok: false, error: 'telephone-invalid-length' })
  })

  it('apagar o dígito a mais devolve o telefone do DDD 55', () => {
    const shown = maskTelephone(typeInto('55996123456', '7'))

    assert.equal(unmaskTelephone(shown.slice(0, -1)), '55996123456')
  })

  for (const { typed, shown, value } of TYPED_WITH_COUNTRY_CODE) {
    it(`[135 @CT-209] digitar ${typed} mostra ${shown}`, () => {
      assert.equal(typeInto('', typed), value)
      assert.equal(maskTelephone(value), shown)
    })
  }

  it('[135 @CT-210] código do país com celular incompleto aparece inteiro e é recusado', () => {
    const value = typeInto('', '558599988776')

    assert.equal(maskTelephone(value), '(55) 85999-88776')
    assert.deepEqual(parseTelephone(value), { ok: false, error: 'telephone-invalid-length' })
  })

  it('colar dígitos demais depois do 55 não vira um telefone cortado', () => {
    const value = unmaskTelephone('55859999988887')

    assert.equal(maskTelephone(value), '(55) 85999-9988887')
    assert.deepEqual(parseTelephone(value), { ok: false, error: 'telephone-invalid-length' })
  })

  it('digitar o número com +55 chega ao mesmo valor que colar', () => {
    assert.equal(typeInto('', '+5585999999999'), '85999999999')
  })

  it('digitar número de outro país conserva o +', () => {
    assert.equal(typeInto('', '+14155550100'), '+14155550100')
  })

  it('digitar um celular formata a cada passo', () => {
    assert.equal(maskTelephone(typeInto('', '8')), '(8')
    assert.equal(maskTelephone(typeInto('', '85322')), '(85) 322')
    assert.equal(maskTelephone(typeInto('', '8532221111')), '(85) 3222-1111')
    assert.equal(maskTelephone(typeInto('', '85999999999')), '(85) 99999-9999')
  })

  it('apaga letras e símbolos', () => {
    assert.equal(unmaskTelephone('85 99999-9999 r.'), '85999999999')
    assert.equal(unmaskTelephone('abc'), '')
  })

  it('não guarda dígito que a tela não mostra', () => {
    assert.equal(unmaskTelephone('(85) 99999-99991'), '85999999999')
  })

  it('mostra o dígito a mais de um telefone já gravado', () => {
    assert.equal(maskTelephone('859999999991'), '(85) 99999-99991')
  })

  it('campo vazio continua vazio', () => {
    assert.equal(maskTelephone(''), '')
    assert.equal(unmaskTelephone(''), '')
  })
})
