import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { usersErrorTag } from '#modules/users/client/data/helpers/users-error-tag.ts'
import { createCoreApiUsersClient } from '#modules/users/server/adapters/core-api/core-api-users.ts'
import { TELEPHONE_ERRORS } from '#shared/contact/telephone.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { err } from '#shared/primitives/result.ts'

const users = createCoreApiUsersClient('http://core/api/v1', 'http://core/api/v2')
const me = { name: 'Ana', email: 'ana@org.dev', telephone: '85999999999' }
const user = { ...me, cpf: '11144477735' }

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const refuseWith = (code: string): void => {
  globalThis.fetch = () =>
    Promise.resolve(
      new Response(JSON.stringify({ error: { code, message: code, requestId: 'r1' } }), {
        status: 422,
        headers: { 'content-type': 'application/json' },
      }),
    )
}

describe('core-api recusa o telefone do usuário', () => {
  for (const code of TELEPHONE_ERRORS) {
    it(`${code}: chega à tela na criação, na edição e em Minha Conta`, async () => {
      refuseWith(code)
      assert.deepEqual(await users.create(user, 'token'), err(code))
      assert.deepEqual(await users.update('u1', user, 'token'), err(code))
      assert.deepEqual(await users.updateMe(me, 'token'), err(code))
    })

    it(`${code}: tem texto para o campo e para o aviso de erro`, () => {
      assert.ok(ptBR[`users.telephone.refusal.${code}`])
      assert.ok(ptBR[usersErrorTag(code)])
    })
  }

  it('outra recusa 422 continua genérica', async () => {
    refuseWith('cpf-invalid')
    assert.deepEqual(await users.create(user, 'token'), err('validation'))
  })
})
