import { style } from '@vanilla-extract/css'

import { brand } from '#shared/ui/brand/grid-brand.values.ts'
import { vars } from '#shared/ui/tokens/index.ts'

export const notice = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space.md,
  padding: vars.space.md,
  marginBlockEnd: vars.space.lg,
  borderRadius: vars.radius.md,
  background: brand.color.warnBg,
  color: brand.color.warnFg,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.sm,
})

export const title = style({ margin: 0, fontWeight: brand.weight.semibold })

export const detail = style({ margin: 0 })
