import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'

import { createTranslator } from '#shared/i18n/index.ts'
import { ptBR } from '#shared/i18n/catalog.pt-BR.ts'

import type { DocumentNotice, NoticeAction } from '../document-notice.view.ts'
import { errorBanner, noticeAction, noticeBanner, noticeText } from '../page/lancar-documento.css.ts'

const t = createTranslator(ptBR)

type ActionHandlers = Readonly<{ onReload: () => void; onBackToList: () => void }>

/** Propriedades do {@link DocumentNoticeBanner}. */
export type DocumentNoticeBannerProps = ActionHandlers & Readonly<{ notice: DocumentNotice }>

function ActionControl({
  action,
  onReload,
  onBackToList,
}: ActionHandlers & Readonly<{ action: NoticeAction }>): ReactNode {
  switch (action.kind) {
    case 'reload':
      return (
        <button type="button" className={noticeAction} onClick={onReload}>
          {t(action.tag)}
        </button>
      )
    case 'open-document':
      return (
        <Link
          to="/financeiro/contas-a-pagar/lancar"
          search={{ id: action.documentId }}
          target="_blank"
          className={noticeAction}
        >
          {t('financial.write.action.openDocument')}
        </Link>
      )
    case 'back-to-list':
      return (
        <button type="button" className={noticeAction} onClick={onBackToList}>
          {t('financial.write.action.backToList')}
        </button>
      )
    default: {
      const exhaustive: never = action
      return exhaustive
    }
  }
}

/** Faixa no topo da tela com o que aconteceu e a ação possível. O que foi digitado continua na tela. */
export function DocumentNoticeBanner({ notice, ...handlers }: DocumentNoticeBannerProps): ReactNode {
  const isError = notice.severity === 'error'
  const missing = notice.missingFields.map((name) => t(`financial.write.missing.${name}`)).join(', ')
  return (
    <div className={isError ? errorBanner : noticeBanner} role={isError ? 'alert' : 'status'}>
      <span className={noticeText}>
        {notice.message ?? t(notice.tag)}
        {missing === '' ? null : ` ${missing}.`}
      </span>
      {notice.action === null ? null : <ActionControl action={notice.action} {...handlers} />}
    </div>
  )
}
