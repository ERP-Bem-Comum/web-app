import type { ReactNode } from 'react'
import {
  createFileRoute,
  Outlet,
  redirect,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router'

import { getCurrentSessionFn } from '#modules/auth/public-api/index.ts'
import { RootPage } from '#modules/shell/public-api/index.ts'
import { QueryError } from '#shared/http/query-error.ts'
import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { PageFailure } from '#shared/ui/index.ts'

const t = createTranslator(ptBR)

/**
 * Páginas que exigem estar conectado. Só vai ao login quem está desconectado: quando o core-api está
 * indisponível não dá para saber, e a página oferece tentar de novo.
 */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    const session = await getCurrentSessionFn()
    switch (session.status) {
      case 'signed-in':
        return { user: session.user }
      case 'signed-out':
        throw redirect({ to: '/login', search: { redirect: location.href } })
      case 'unavailable':
        throw new QueryError({ kind: 'connectivity' })
      default: {
        const exhaustive: never = session
        return exhaustive
      }
    }
  },
  component: RouteComponent,
  errorComponent: RouteFailure,
})

function RouteComponent(): ReactNode {
  const { user } = Route.useRouteContext()
  return (
    <RootPage user={user}>
      <Outlet />
    </RootPage>
  )
}

function RouteFailure({ reset }: ErrorComponentProps): ReactNode {
  const router = useRouter()
  return (
    <PageFailure
      message={t('common.pageFailure.message')}
      actionLabel={t('common.pageFailure.retry')}
      onAction={() => {
        reset()
        void router.invalidate()
      }}
    />
  )
}
