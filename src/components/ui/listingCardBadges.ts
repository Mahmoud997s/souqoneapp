import { Colors } from '../../constants/colors'
import { FEATURES } from '../../constants/features'
import type { ListingCardBadge } from './ListingCardBase'

/**
 * The "مميز" badge each listing card adds last. Empty while payments are disabled,
 * so cards can always spread it: `badges.push(...premiumBadges(item.isPremium))`.
 */
export function premiumBadges(isPremium: unknown): ListingCardBadge[] {
  if (!FEATURES.PAYMENTS_ENABLED || !isPremium) return []
  return [
    {
      key: 'premium',
      label: 'مميز',
      backgroundColor: Colors.primaryDark,
      textColor: Colors.white,
      iconName: 'star',
    },
  ]
}

/**
 * The pill on a card's photo, in one of the two colours of the card look (stage 3):
 * - 'teal': teal with white text, for rent and mobile service;
 * - 'soft': pale mint with teal text, for the condition and every other pill.
 */
export function cardImagePill(
  key: string,
  label: string,
  tone: 'teal' | 'soft',
  iconName?: string
): ListingCardBadge {
  return {
    key,
    label,
    backgroundColor: tone === 'teal' ? Colors.primary : Colors.paleMint,
    textColor: tone === 'teal' ? Colors.white : Colors.primary,
    ...(iconName ? { iconName } : {}),
  }
}
