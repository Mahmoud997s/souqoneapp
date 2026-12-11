/**
 * Test-only helpers for calculating static card height estimates from styles.
 * (Static estimate from styles, NOT device-measured).
 *
 * Card body since the stage 3 look: title, one row of spec pills, then the seller.
 * Price, "negotiable", place and photo count sit on the image, so they add no body height.
 *
 * NOTE: If a new row, margin, or padding is added to ListingCardBase or SkeletonCard JSX,
 * it must be added to these calculation helpers as well.
 */
import { CardSystem } from '../../constants/cardSystem'
import { listingCardBaseStyles } from '../../components/ui/ListingCardBase'
import { cardQuickChatButtonStyles } from '../../components/ui/CardQuickChatButton'
import { skeletonCardStyles } from '../../components/ui/SkeletonCard'

const n = (v: unknown): number => Number(v ?? 0)

export function computeStaticCardBodyHeight(
  styles: typeof listingCardBaseStyles = listingCardBaseStyles,
  isCompact: boolean = false
): number {
  const pad = isCompact ? styles.cardDetailsCompact : styles.cardDetails
  const padTotal = n(pad.paddingTop) + n(pad.paddingBottom)

  // Title (one line) + its bottom margin
  const titleLine = isCompact ? n(styles.cardTitleCompact.lineHeight) : n(CardSystem.typography.title.lineHeight)
  const titleGap = isCompact ? n(styles.cardTitleCompact.marginBottom) : n(styles.cardTitle.marginBottom)

  // One row of pills: padding top+bottom + border top+bottom (1 each) + text line + the row's bottom margin
  const pillPadV = isCompact ? n(styles.detailPillCompact.paddingVertical) : n(styles.detailPill.paddingVertical)
  const pillRow = pillPadV * 2 + 2 + n(CardSystem.typography.pillText.lineHeight)
  const pillGap = isCompact ? n(styles.detailsListCompact.marginBottom) : n(styles.detailsList.marginBottom)

  // Seller
  let seller: number
  if (isCompact) {
    // One line: photo/letter, name, mark, time
    seller = n(styles.sellerLine.height)
  } else {
    // Row: top padding + top border + the tallest of: name+time column, quick chat button, photo
    const textCol = n(styles.sellerName.lineHeight) + n(styles.sellerTime.lineHeight)
    const b = cardQuickChatButtonStyles.button
    const chatButton = n(b.paddingVertical) * 2 + n(b.borderWidth) * 2 + n(cardQuickChatButtonStyles.label.lineHeight)
    const avatar = 24
    seller = n(styles.sellerRow.paddingTop) + n(styles.sellerRow.borderTopWidth) + Math.max(textCol, chatButton, avatar)
  }

  return padTotal + titleLine + titleGap + pillRow + pillGap + seller
}

export function computeStaticSkeletonBodyHeight(
  styles: typeof skeletonCardStyles = skeletonCardStyles,
  isCompact: boolean = false
): number {
  const pad = isCompact ? styles.bodyCompact : styles.body
  const padTotal = n(pad.paddingTop) + n(pad.paddingBottom)
  const title = isCompact
    ? n(styles.titleRowCompact.height) + n(styles.titleRowCompact.marginBottom)
    : n(styles.titleRow.height) + n(styles.titleRow.marginBottom)
  const chips = isCompact
    ? n(styles.chipCompact.height) + n(styles.chipsRowCompact.marginBottom)
    : n(styles.chip.height) + n(styles.chipsRow.marginBottom)
  const seller = isCompact ? n(styles.sellerLine.height) : n(styles.sellerRow.height)
  return padTotal + title + chips + seller
}
