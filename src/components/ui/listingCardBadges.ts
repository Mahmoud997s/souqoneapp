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
