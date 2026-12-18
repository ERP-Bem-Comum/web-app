import type { ReactNode } from 'react'

import type { RegistrationIssue } from '#modules/partners/client/domain/registration-issues.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { createTranslator } from '#shared/i18n/index.ts'
import { BrandChip } from '#shared/ui/brand/brand-data-table.component.tsx'
import { BrandIssueNotice } from '#shared/ui/brand/brand-issue-notice.component.tsx'

const t = createTranslator(ptBR)

/** Propriedades do {@link RegistrationIssueNotice}. */
export type RegistrationIssueNoticeProps = Readonly<{
  issues: readonly RegistrationIssue[]
  /** Leva ao campo a corrigir. Ausente para quem só consulta. */
  onFix?: (() => void) | undefined
}>

/** Aviso, no topo do cadastro, do que precisa de correção. Sem pendência, não mostra nada. */
export function RegistrationIssueNotice({ issues, onFix }: RegistrationIssueNoticeProps): ReactNode {
  return issues.map(({ field, level, reason }) => (
    <BrandIssueNotice
      key={field}
      label={t('partners.issue.label')}
      title={t(`partners.issue.${level}.title`)}
      details={[t(`partners.pixKey.refusal.${reason}`), t(`partners.issue.${level}.effect`)]}
      fixLabel={t('partners.issue.fix')}
      onFix={onFix}
    />
  ))
}

/** Selo da grade para o cadastro com correção obrigatória. */
export function RegistrationIssueBadge(): ReactNode {
  return <BrandChip tone="warn" label={t('partners.issue.fix')} />
}
