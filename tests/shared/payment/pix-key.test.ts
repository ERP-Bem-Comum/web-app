import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import { parseNewPixKey, parsePixKey, revisePixKey, type PixKey } from '#shared/payment/pix-key.ts'
import { PixKeySchema } from '#shared/payment/pix-key.schema.ts'

type Accepted = Readonly<{ informed: PixKey; key: string }>
type Refused = Readonly<{ informed: PixKey; error: string }>

const nameOf = ({ keyType, key }: PixKey): string =>
  `${keyType} "${key.slice(0, 40)}" (${String(key.length)})`

describe('parsePixKey: regra do core-api', () => {
  const accepted: readonly Accepted[] = [
    { informed: { keyType: 'phone', key: '(85) 99999-8888' }, key: '+5585999998888' },
    { informed: { keyType: 'phone', key: '85999998888' }, key: '+5585999998888' },
    { informed: { keyType: 'phone', key: '+55 85 99999-8888' }, key: '+5585999998888' },
    { informed: { keyType: 'email', key: '  Fulano@Exemplo.com ' }, key: 'Fulano@Exemplo.com' },
    { informed: { keyType: 'cpf', key: '111.444.777-00' }, key: '111.444.777-00' },
    { informed: { keyType: 'cnpj', key: 'x' }, key: 'x' },
    { informed: { keyType: 'random-key', key: '1234' }, key: '1234' },
    { informed: { keyType: 'email', key: 'a'.repeat(99) }, key: 'a'.repeat(99) },
  ]
  for (const { informed, key } of accepted) {
    it(`aceita ${nameOf(informed)}`, () => {
      assert.deepEqual(parsePixKey(informed), { ok: true, value: { keyType: informed.keyType, key } })
    })
  }

  const refused: readonly Refused[] = [
    { informed: { keyType: 'email', key: '  ' }, error: 'invalid-pix-key' },
    { informed: { keyType: 'phone', key: '  ' }, error: 'invalid-pix-key' },
    { informed: { keyType: 'email', key: 'a'.repeat(100) }, error: 'invalid-pix-key' },
    { informed: { keyType: 'email', key: 'joão@exemplo.com' }, error: 'invalid-pix-key' },
    { informed: { keyType: 'email', key: 'fulano\t@exemplo.com' }, error: 'invalid-pix-key' },
    { informed: { keyType: 'phone', key: '(85) 3333-4444' }, error: 'invalid-pix-key' },
    { informed: { keyType: 'phone', key: '(20) 99999-8888' }, error: 'telephone-unknown-area-code' },
    { informed: { keyType: 'phone', key: 'abc' }, error: 'telephone-invalid-character' },
  ]
  for (const { informed, error } of refused) {
    it(`recusa ${nameOf(informed)} com ${error}`, () => {
      assert.deepEqual(parsePixKey(informed), { ok: false, error })
    })
  }
})

describe('parseNewPixKey: regra do core-api e a conferência do tipo', () => {
  const accepted: readonly Accepted[] = [
    { informed: { keyType: 'cpf', key: '111.444.777-35' }, key: '11144477735' },
    { informed: { keyType: 'cnpj', key: '11.222.333/0001-81' }, key: '11222333000181' },
    { informed: { keyType: 'email', key: ' fulano@exemplo.com ' }, key: 'fulano@exemplo.com' },
    { informed: { keyType: 'phone', key: '(85) 99999-8888' }, key: '+5585999998888' },
    {
      informed: { keyType: 'random-key', key: '550e8400-e29b-41d4-a716-446655440000' },
      key: '550e8400-e29b-41d4-a716-446655440000',
    },
  ]
  for (const { informed, key } of accepted) {
    it(`aceita ${nameOf(informed)}`, () => {
      assert.deepEqual(parseNewPixKey(informed), { ok: true, value: { keyType: informed.keyType, key } })
    })
  }

  const refused: readonly Refused[] = [
    { informed: { keyType: 'cpf', key: '111.444.777-00' }, error: 'invalid-cpf' },
    { informed: { keyType: 'cpf', key: 'CPF 111.444.777-35' }, error: 'invalid-cpf' },
    { informed: { keyType: 'cnpj', key: '11.222.333/0001-00' }, error: 'invalid-cnpj' },
    { informed: { keyType: 'email', key: 'financeiro@' }, error: 'email-invalid-format' },
    { informed: { keyType: 'random-key', key: '1234' }, error: 'invalid-pix-key' },
    { informed: { keyType: 'phone', key: '(85) 3222-1111' }, error: 'invalid-pix-key' },
    { informed: { keyType: 'cpf', key: ' ' }, error: 'invalid-pix-key' },
  ]
  for (const { informed, error } of refused) {
    it(`recusa ${nameOf(informed)} com ${error}`, () => {
      assert.deepEqual(parseNewPixKey(informed), { ok: false, error })
    })
  }
})

describe('revisePixKey: a conferência do tipo só vale para chave nova ou alterada', () => {
  const stored: PixKey = { keyType: 'cpf', key: '111.444.777-00' }

  it('mantém a chave gravada que o core-api aceita', () => {
    assert.deepEqual(revisePixKey(stored, stored), { ok: true, value: stored })
  })

  it('recusa a chave gravada que o core-api não aceita', () => {
    const landline: PixKey = { keyType: 'phone', key: '8532221111' }
    assert.deepEqual(revisePixKey(landline, landline), { ok: false, error: 'invalid-pix-key' })
  })

  it('confere o tipo quando a chave muda', () => {
    assert.deepEqual(revisePixKey({ ...stored, key: '111.444.777-01' }, stored), {
      ok: false,
      error: 'invalid-cpf',
    })
  })

  it('confere o tipo quando só o tipo muda', () => {
    assert.deepEqual(revisePixKey({ ...stored, keyType: 'cnpj' }, stored), {
      ok: false,
      error: 'invalid-cnpj',
    })
  })

  it('confere o tipo quando não havia chave gravada', () => {
    assert.deepEqual(revisePixKey(stored, null), { ok: false, error: 'invalid-cpf' })
  })
})

describe('PixKeySchema', () => {
  it('entrega a chave normalizada', () => {
    assert.deepEqual(PixKeySchema.parse({ keyType: 'phone', key: '(85) 99999-8888' }), {
      keyType: 'phone',
      key: '+5585999998888',
    })
  })

  it('aponta o campo da chave com o código da recusa', () => {
    const parsed = PixKeySchema.safeParse({ keyType: 'phone', key: '(20) 99999-8888' })
    assert.deepEqual(
      parsed.error?.issues.map(({ path, message }) => ({ path, message })),
      [{ path: ['key'], message: 'telephone-unknown-area-code' }],
    )
  })

  it('recusa tipo de chave desconhecido', () => {
    assert.equal(PixKeySchema.safeParse({ keyType: 'random', key: 'x' }).success, false)
  })
})
