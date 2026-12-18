import type { ReactNode } from 'react'

import { btnGhost } from './brand-form.css.ts'
import { detail, notice, title as titleClass } from './brand-issue-notice.css.ts'

/** Propriedades do {@link BrandIssueNotice}, com os textos já traduzidos. */
export type BrandIssueNoticeProps = Readonly<{
  label: string
  title: string
  details: readonly string[]
  fixLabel: string
  /** Leva ao campo a corrigir. Ausente para quem só consulta. */
  onFix?: (() => void) | undefined
}>

/** Aviso, no topo de um cadastro, de informação gravada que precisa de correção. */
export function BrandIssueNotice(props: BrandIssueNoticeProps): ReactNode {
  return (
    <section className={notice} aria-label={props.label}>
      <div>
        <p className={titleClass}>{props.title}</p>
        {props.details.map((text) => (
          <p key={text} className={detail}>
            {text}
          </p>
        ))}
      </div>
      {props.onFix === undefined ? null : (
        <button type="button" className={btnGhost} onClick={props.onFix}>
          {props.fixLabel}
        </button>
      )}
    </section>
  )
}
