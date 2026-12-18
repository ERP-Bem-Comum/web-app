import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { pixKeyFeedback, refusedPixKey } from '#modules/partners/client/data/helpers/pix-key-refusal.ts'
import type { PartnersError } from '#modules/partners/client/data/repository/partners-error.ts'
import type { PixKey } from '#shared/payment/pix-key.ts'
import { err, ok, type Result } from '#shared/primitives/result.ts'

const CPF_KEY: PixKey = { keyType: 'cpf', key: '11144477735' }
const NO_ERRORS = { errors: {}, pixKeyError: null }

describe('refusedPixKey', () => {
  type Submission = Parameters<typeof refusedPixKey>[0]
  const refusedWith = (error: PartnersError): Result<unknown, PartnersError> => err(error)

  it('devolve a chave enviada quando o servidor a recusou', () => {
    const mutation = { isPending: false, data: refusedWith('invalid-pix-key') }

    assert.deepEqual(refusedPixKey(mutation, CPF_KEY), CPF_KEY)
  })

  for (const [when, mutation] of Object.entries<Submission>({
    'ainda não houve envio': { isPending: false, data: undefined },
    'o envio está em andamento': { isPending: true, data: refusedWith('invalid-pix-key') },
    'o cadastro foi salvo': { isPending: false, data: ok({}) },
    'a recusa foi por outro motivo': { isPending: false, data: refusedWith('validation') },
  })) {
    it(`devolve null quando ${when}`, () => {
      assert.equal(refusedPixKey(mutation, CPF_KEY), null)
    })
  }
})

describe('pixKeyFeedback', () => {
  it('marca o campo enquanto ele tem a chave recusada', () => {
    const feedback = pixKeyFeedback(NO_ERRORS, { informed: CPF_KEY, stored: null, refused: CPF_KEY })

    assert.deepEqual(feedback, { errors: { 'pixKey.key': true }, pixKeyError: 'invalid-pix-key' })
  })

  it('reconhece a chave recusada mesmo digitada com pontuação', () => {
    const informed: PixKey = { keyType: 'cpf', key: '111.444.777-35' }

    assert.equal(
      pixKeyFeedback(NO_ERRORS, { informed, stored: null, refused: CPF_KEY }).pixKeyError,
      'invalid-pix-key',
    )
  })

  it('deixa de marcar o campo quando a chave muda', () => {
    const informed: PixKey = { keyType: 'email', key: 'financeiro@acme.dev' }

    assert.deepEqual(pixKeyFeedback(NO_ERRORS, { informed, stored: null, refused: CPF_KEY }), NO_ERRORS)
  })

  it('deixa de marcar o campo quando a chave é apagada', () => {
    assert.deepEqual(
      pixKeyFeedback(NO_ERRORS, { informed: { keyType: 'cpf', key: ' ' }, stored: null, refused: CPF_KEY }),
      NO_ERRORS,
    )
  })

  it('mantém os erros que a própria tela encontrou', () => {
    const local = { errors: { name: true, 'pixKey.key': true }, pixKeyError: 'invalid-cpf' } as const

    assert.deepEqual(pixKeyFeedback(local, { informed: CPF_KEY, stored: null, refused: null }), local)
    assert.deepEqual(pixKeyFeedback(local, { informed: CPF_KEY, stored: null, refused: CPF_KEY }), local)
  })
})
