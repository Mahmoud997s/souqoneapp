import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

export const PostCategoryTokens = {
  sheetTopRadius: 32,
  side: Spacing.space4,
  handle: { width: 32, height: 4, top: 22, after: 22 },
  title: Typography.heading.heavy,
  titleAfter: 5,
  columns: 3,
  gap: Spacing.space2,
  /** Under the last card, over the phone's own bar. */
  bottom: Spacing.space4,
  cardRadius: Radius.lg,
  /** Width over height. */
  photoRatio: 1.63,
  label: Typography.body.bold,
  labelPadding: 5,
  /** How far down a drag closes the sheet. */
  dragDismissThreshold: 60,
} as const
