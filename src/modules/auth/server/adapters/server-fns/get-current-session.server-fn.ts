import { createServerFn } from '@tanstack/react-start'

import type { CurrentSession } from '#modules/auth/server/application/queries/session-access.use-case.ts'

import { requestCurrentSession } from '../request-session.ts'

/** Diz à tela quem está conectado e o que pode fazer. As ações não precisam dela. */
export const getCurrentSessionFn = createServerFn({ method: 'GET' }).handler((): Promise<CurrentSession> =>
  requestCurrentSession(),
)
