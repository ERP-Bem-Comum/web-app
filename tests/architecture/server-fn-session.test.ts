import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { globSync, readFileSync } from 'node:fs'

const sources = globSync('src/**/*.{ts,tsx}').map((path) => ({ path, text: readFileSync(path, 'utf8') }))

const AUTH_OWN_FNS = /^src\/modules\/auth\/server\/adapters\//

const pathsWith = (pattern: RegExp, skip = AUTH_OWN_FNS): readonly string[] =>
  sources.filter(({ path, text }) => !skip.test(path) && pattern.test(text)).map(({ path }) => path)

describe('arquitetura: sessão nas server functions', () => {
  it('[137 @CT-004] nenhuma server function de módulo consulta o usuário antes de agir', () => {
    const fns = pathsWith(/getCurrentUserFn|getCurrentSessionFn/).filter((path) =>
      path.includes('/server/adapters/'),
    )
    assert.deepEqual(fns, [])
  })

  it('[137 @CT-001] a falta de acesso nunca vira sempre "sessão expirada"', () => {
    const refusals = sources.flatMap(({ path, text }) =>
      [
        ...text.matchAll(
          /if \(!access\.ok\)\s*\{?\s*(return [^\n]*(?:\n(?!\s*const )[^\n]*)*?)\n\s*(?:const|\})/g,
        ),
      ].map((match) => ({ path, refusal: match[1] ?? '' })),
    )
    const hidingTheReason = refusals.filter(
      ({ refusal }) => refusal.includes('error') && !refusal.includes('access.error'),
    )

    assert.ok(refusals.length > 100, 'o teste deixou de reconhecer o formato das server functions')
    assert.deepEqual(hidingTheReason, [])
  })

  it('[137 @CT-005] o token não sai por nenhuma server function', () => {
    assert.deepEqual(pathsWith(/resolveAccessTokenFn/, /^$/), [])
    const rpcReturningToken = sources.filter(
      ({ text }) => text.includes('createServerFn(') && /Promise<[^>]*accessToken/.test(text),
    )
    assert.deepEqual(
      rpcReturningToken.map(({ path }) => path),
      [],
    )
  })
})
