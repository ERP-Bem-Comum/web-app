import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'

import {
  createGetCurrentSession,
  createGetSessionAccess,
} from '#modules/auth/server/application/queries/session-access.use-case.ts'
import type { AuthError } from '#modules/auth/server/domain/errors/auth.errors.ts'
import type { AuthUser, Session, SessionId } from '#modules/auth/server/domain/session/session.types.ts'
import { err, ok, type Result } from '#shared/primitives/result.ts'

const SID = 's1' as SessionId
const SESSION: Session = {
  sessionId: SID,
  userId: 'user-1',
  accessToken: 'token-1',
  refreshToken: 'refresh-1',
  accessExpiresAt: 10_000,
  refreshExpiresAt: 99_000,
  persistent: false,
}
const USER: AuthUser = { userId: 'user-1', permissions: ['fiscal-document:read'] }

const TRANSIENT = ['rate-limited', 'connectivity', 'server'] as const
const REFUSED = ['session-not-found', 'refresh-expired', 'unauthorized', 'user-disabled'] as const

const deps = (session: Result<Session, AuthError>, me: Result<AuthUser, AuthError> = ok(USER)) => {
  const ended: string[] = []
  return {
    ended,
    resolveSession: () => Promise.resolve(session),
    getMe: () => Promise.resolve(me),
    onSessionEnded: () => {
      ended.push('ended')
    },
  }
}

describe('acesso de uma ação', () => {
  it('devolve o token e o usuário da sessão', async () => {
    assert.deepEqual(await createGetSessionAccess(deps(ok(SESSION)))(SID), {
      ok: true,
      value: { accessToken: 'token-1', userId: 'user-1' },
    })
  })

  it('sem cookie, não autorizado', async () => {
    const d = deps(ok(SESSION))
    assert.deepEqual(await createGetSessionAccess(d)(undefined), { ok: false, error: 'unauthorized' })
    assert.deepEqual(d.ended, [])
  })

  for (const error of TRANSIENT) {
    it(`[137 @CT-001] ${error} é indisponibilidade, e a sessão continua`, async () => {
      const d = deps(err(error))
      assert.deepEqual(await createGetSessionAccess(d)(SID), { ok: false, error: 'connectivity' })
      assert.deepEqual(d.ended, [])
    })
  }

  for (const error of REFUSED) {
    it(`[137 @CT-002] ${error} encerra a sessão`, async () => {
      const d = deps(err(error))
      assert.deepEqual(await createGetSessionAccess(d)(SID), { ok: false, error: 'unauthorized' })
      assert.deepEqual(d.ended, ['ended'])
    })
  }
})

describe('usuário atual', () => {
  it('conectado', async () => {
    assert.deepEqual(await createGetCurrentSession(deps(ok(SESSION)))(SID), {
      status: 'signed-in',
      user: { userId: 'user-1', permissions: ['fiscal-document:read'] },
    })
  })

  it('sem cookie, desconectado', async () => {
    assert.deepEqual(await createGetCurrentSession(deps(ok(SESSION)))(undefined), { status: 'signed-out' })
  })

  for (const error of TRANSIENT) {
    it(`[137 @CT-003] ${error} ao renovar ou ao consultar o usuário não desconecta`, async () => {
      for (const d of [deps(err(error)), deps(ok(SESSION), err(error))]) {
        assert.deepEqual(await createGetCurrentSession(d)(SID), { status: 'unavailable' })
        assert.deepEqual(d.ended, [])
      }
    })
  }

  it('[137 @CT-002] recusa ao renovar ou ao consultar o usuário desconecta', async () => {
    for (const d of [deps(err('refresh-expired')), deps(ok(SESSION), err('unauthorized'))]) {
      assert.deepEqual(await createGetCurrentSession(d)(SID), { status: 'signed-out' })
      assert.deepEqual(d.ended, ['ended'])
    }
  })
})
