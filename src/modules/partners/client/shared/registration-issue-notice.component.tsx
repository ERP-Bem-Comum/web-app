import type { ReactNode } from 'react'

import type { RegistrationIssue } from '#modules/partners/client/domain/registration-issues.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { createTranslator } from '#shared/i18n/index.ts'
import { BrandChip } from '#shared/ui/brand/brand-data-table.component.tsx'
import { btnGhost } from '#shared/ui/brand/brand-form.css.ts'

import { detail, notice, title } from './registration-issue-notice.css.ts'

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
    <section key={field} className={notice} aria-label={t('partners.issue.label')}>
      <div>
        <p className={title}>{t(`partners.issue.${level}.title`)}</p>
        <p className={detail}>{t(`partners.pixKey.refusal.${reason}`)}</p>
        <p className={detail}>{t(`partners.issue.${level}.effect`)}</p>
      </div>
      {onFix === undefined ? null : (
        <button type="button" className={btnGhost} onClick={onFix}>
          {t('partners.issue.fix')}
        </button>
      )}
    </section>
  ))
}

/** Selo da grade para o cadastro com correção obrigatória. */
export function RegistrationIssueBadge(): ReactNode {
  return <BrandChip tone="warn" label={t('partners.issue.fix')} />
}
