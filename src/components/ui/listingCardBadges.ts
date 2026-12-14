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

/**
 * Small and micro cards show one badge on the photo (Dec 13: "1 فقط الاهم"). This is the one
 * order that picks it, most important first: what the deal is (rent, mobile service, sale with
 * an operating contract, with a driver), then the condition. A key not listed comes last.
 * "مميز" leads while payments are on; premiumBadges() is empty while they are off.
 */
export const CARD_BADGE_PRIORITY: readonly string[] = [
  'premium',
  'rental',
  'home',
  'contract',
  'driver',
  'new',
  'like_new',
  'refurbished',
  'used',
]

/** The most important badge by CARD_BADGE_PRIORITY; on a tie, the card's own order wins. */
export function pickPrimaryBadge(badges: readonly ListingCardBadge[]): ListingCardBadge | null {
  let best: ListingCardBadge | null = null
  let bestRank = Number.POSITIVE_INFINITY
  for (const badge of badges) {
    const index = CARD_BADGE_PRIORITY.indexOf(badge.key)
    const rank = index === -1 ? CARD_BADGE_PRIORITY.length : index
    if (rank < bestRank) {
      best = badge
      bestRank = rank
    }
  }
  return best
}
