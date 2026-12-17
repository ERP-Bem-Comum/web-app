import type { ReactNode } from 'react'

import { Button } from '../../atoms/index.ts'

import { failure, failureAction } from './page-failure.css.ts'

/** Propriedades da {@link PageFailure}. */
export type PageFailureProps = Readonly<{ message: string; actionLabel: string; onAction: () => void }>

/** Ocupa o lugar de uma página que não abriu, com uma ação para tentar de novo. */
export function PageFailure({ message, actionLabel, onAction }: PageFailureProps): ReactNode {
  return (
    <div className={failure} role="alert">
      <p>{message}</p>
      <div className={failureAction}>
        <Button onClick={onAction}>{actionLabel}</Button>
      </div>
    </div>
  )
}
