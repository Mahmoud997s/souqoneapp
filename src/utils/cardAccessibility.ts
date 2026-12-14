/**
 * What VoiceOver reads for a listing card (plan G6): the title, the price and
 * the place, then "مباع" when it is sold. One label for the whole card, so the
 * card is one stop and not a stop per line of text.
 */
export function listingCardAccessibilityLabel({
  title,
  priceLabel,
  place,
  sold,
}: {
  title: string
  priceLabel: string
  place?: string | null
  sold?: boolean
}): string {
  return [title, priceLabel, place, sold ? 'مباع' : null]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter((part) => part.length > 0)
    .join('، ')
}

export const CARD_SHARE_LABEL = 'مشاركة الإعلان'

export function cardFavoriteLabel(isFavorite: boolean): string {
  return isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'
}
