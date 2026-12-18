import type { ReactNode } from 'react'

import type { TelephoneError } from '#shared/contact/telephone.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'
import { createTranslator } from '#shared/i18n/index.ts'
import { BrandIssueNotice } from '#shared/ui/brand/brand-issue-notice.component.tsx'

const t = createTranslator(ptBR)

/** Propriedades do {@link TelephoneIssueNotice}. */
export type TelephoneIssueNoticeProps = Readonly<{
  reason: TelephoneError | null
  /** Leva ao campo do telefone. Ausente para quem só consulta. */
  onFix?: (() => void) | undefined
}>

/** Aviso de que o telefone gravado do usuário precisa de correção. Sem motivo, não mostra nada. */
export function TelephoneIssueNotice({ reason, onFix }: TelephoneIssueNoticeProps): ReactNode {
  if (reason === null) return null
  return (
    <BrandIssueNotice
      label={t('users.telephone.issue.label')}
      title={t('users.telephone.issue.title')}
      details={[t(`users.telephone.refusal.${reason}`), t('users.telephone.issue.effect')]}
      fixLabel={t('users.telephone.issue.fix')}
      onFix={onFix}
    />
  )
}
