import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import { maskPixKey, unmaskPixKey } from '#shared/payment/pix-key-input.ts'
import type { PixKey, PixKeyType } from '#shared/payment/pix-key.ts'

const TYPED: readonly Readonly<{ keyType: PixKeyType; typed: string; shown: string; value: string }>[] = [
  { keyType: 'phone', typed: '85999887766', shown: '(85) 99988-7766', value: '85999887766' },
  { keyType: 'phone', typed: '+5585999887766', shown: '(85) 99988-7766', value: '85999887766' },
  { keyType: 'phone', typed: '85abc999887766', shown: '(85) 99988-7766', value: '85999887766' },
  { keyType: 'cpf', typed: '11144477735', shown: '111.444.777-35', value: '11144477735' },
  { keyType: 'cnpj', typed: '11222333000181', shown: '11.222.333/0001-81', value: '11222333000181' },
  {
    keyType: 'email',
    typed: 'financeiro@acme.dev',
    shown: 'financeiro@acme.dev',
    value: 'financeiro@acme.dev',
  },
  { keyType: 'random-key', typed: '123e4567-e89b', shown: '123e4567-e89b', value: '123e4567-e89b' },
]

const UNFIT: readonly PixKey[] = [
  { keyType: 'phone', key: 'maria@acme.dev' },
  { keyType: 'cpf', key: '111444777350' },
  { keyType: 'cnpj', key: '11222333000181 filial' },
]

/** Digita um caractere por vez, como o campo controlado faz. */
const typeInto = (keyType: PixKeyType, keys: string): string =>
  Array.from(keys).reduce((key, char) => unmaskPixKey(keyType, maskPixKey({ keyType, key }) + char), '')

describe('máscara da chave Pix', () => {
  for (const { keyType, typed, shown, value } of TYPED) {
    it(`[135 @CT-005] digitar ${typed} em ${keyType} mostra ${shown}`, () => {
      assert.equal(typeInto(keyType, typed), value)
      assert.equal(maskPixKey({ keyType, key: value }), shown)
    })
  }

  for (const pixKey of UNFIT) {
    it(`[135 @CT-006] ${pixKey.keyType} gravada como "${pixKey.key}" aparece como foi gravada`, () => {
      assert.equal(maskPixKey(pixKey), pixKey.key)
    })
  }

  it('mostra formatada a chave de telefone gravada em E.164', () => {
    assert.equal(maskPixKey({ keyType: 'phone', key: '+5585999887766' }), '(85) 99988-7766')
  })

  it('não guarda dígito que a tela não mostra', () => {
    assert.equal(unmaskPixKey('cpf', '111.444.777-350'), '11144477735')
    assert.equal(unmaskPixKey('cnpj', '11.222.333/0001-810'), '11222333000181')
  })

  it('chave vazia continua vazia', () => {
    assert.equal(maskPixKey({ keyType: 'cpf', key: '' }), '')
    assert.equal(unmaskPixKey('phone', ''), '')
  })
})
