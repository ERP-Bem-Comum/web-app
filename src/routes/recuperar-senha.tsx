/**
 * Rota /recuperar-senha (pública) — composition root / framework glue (fora da matriz de camadas).
 * Fluxo "Esqueci Minha Senha" (#037). beforeLoad: se já logado, vai ao dashboard (não faz sentido
 * recuperar senha autenticado). Renderiza a ForgotPasswordPage (consome a public-api da Auth).
 */
import { createFileRoute, redirect } from '@tanstack/react-router'

import { getCurrentSessionFn } from '#modules/auth/public-api/index.ts'
import { ForgotPasswordPage } from '#modules/auth/client/forgot-password/page/forgot-password.page.tsx'

export const Route = createFileRoute('/recuperar-senha')({
  beforeLoad: async () => {
    const session = await getCurrentSessionFn()
    if (session.status === 'signed-in') throw redirect({ to: '/dashboard' })
  },
  component: ForgotPasswordPage,
})
