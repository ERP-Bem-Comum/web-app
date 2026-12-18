import { style } from '@vanilla-extract/css'

import { vars } from '../../tokens/index.ts'

export const failure = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: vars.space.lg,
  minBlockSize: '100dvh',
  padding: vars.space.xl,
  textAlign: 'center',
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.md,
  color: vars.color.text.primary,
})

/** Limita o botão, que por padrão ocupa a largura toda. */
export const failureAction = style({ inlineSize: '12rem' })
