import { Colors } from './colors'
import { Radius } from './radius'
import { Spacing } from './spacing'
import { WIZARD_STICKY_FOOTER_CONTENT_HEIGHT } from '../components/ui/WizardStickyFooter'

/**
 * Shared visual tokens for the Reviews screen and all review cards
 * (ReviewsSummaryCard, ReviewCard, ReviewWriteForm, SellerRatingBlock, OperatorReviewsCard).
 */
export const ReviewsTokens = {
  pageBackground: Colors.slateTintBg,
  pagePadding: Spacing.space4,
  cardBackground: Colors.white,
  cardRadius: Radius.lg,
  cardPadding: Spacing.space4,
  cardGap: Spacing.space3,
  cardBorderWidth: 1,
  cardBorderColor: Colors.border,

  starDisplayGap: 3,
  starFilledColor: Colors.warning,
  starEmptyColor: Colors.slateBorderStrong,
  summaryStarSize: 16,
  cardStarSize: 14,
  inputStarSize: 32,

  avatarSize: 40,
  avatarBackground: Colors.slateTintBg,
  touchTarget: Spacing.touch,

  scoreFontSize: 26,
  scoreLineHeight: 34,
  countFontSize: 18,
  countLineHeight: 26,
  captionFontSize: 12,
  reviewerNameFontSize: 14,
  commentFontSize: 13,
  commentLineHeight: 21,
  errorIconSize: 15,
  disabledSubmitOpacity: 0.5,
} as const

/**
 * Bottom clearance so scrollable list content and the write form never sit behind
 * the floating `WizardStickyFooter`.
 */
export function getReviewsBottomClearance(bottomInset: number): number {
  return WIZARD_STICKY_FOOTER_CONTENT_HEIGHT + Math.max(bottomInset, Spacing.space3)
}
