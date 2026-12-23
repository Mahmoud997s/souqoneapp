import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'

export const PostCategoryTokens = {
  sheetTopRadius: 32,
  side: Spacing.space4,
  handle: { width: 32, height: 4, top: 22, after: 22 },
  title: 18,
  titleLine: 28,
  titleAfter: Spacing.space2,
  columns: 3,
  gap: Spacing.space2,
  /** Under the last card, over the phone's own bar. */
  bottom: Spacing.space4,
  cardRadius: Radius.lg,
  /** Width over height. */
  photoRatio: 1.63,
  label: 14,
  labelLine: 22,
  labelPadding: 6,
  /** How far down a drag closes the sheet. */
  dragDismissThreshold: 60,
} as const
