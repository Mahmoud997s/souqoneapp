/**
 * What VoiceOver reads for a listing card (plan G6): the title, the price,
 * "قابل للتفاوض" when the card shows it, the place, then the status that ended it ("مباع", "مؤرشف").
 * One label for the whole card, so the card is one stop and not a stop per line of text.
 */
export function listingCardAccessibilityLabel({
  title,
  priceLabel,
  negotiable,
  place,
  status,
}: {
  title: string
  priceLabel: string
  negotiable?: boolean
  place?: string | null
  status?: string | null
}): string {
  return [title, priceLabel, negotiable ? CARD_NEGOTIABLE_LABEL : null, place, status]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter((part) => part.length > 0)
    .join('، ')
}

/** The same words the card draws on its photo. */
export const CARD_NEGOTIABLE_LABEL = 'قابل للتفاوض'

export const CARD_SHARE_LABEL = 'مشاركة الإعلان'

export function cardFavoriteLabel(isFavorite: boolean): string {
  return isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'
}
