import { SECTION_NAMES } from '../../../constants/sectionNames'
import type { PublicProfileListingVertical } from '../../../hooks/public-profile/publicProfileKeys'
import type { PublicProfileCounts } from '../../../types/profile.types'

/** The sections of a seller's ads, in the order of their pills. */
export const SELLER_SECTIONS: readonly {
  key: PublicProfileListingVertical
  label: string
  countKey: keyof PublicProfileCounts
  empty: string
}[] = [
  { key: 'car', label: SECTION_NAMES.cars, countKey: 'listings', empty: 'لا توجد سيارات حالياً' },
  { key: 'bus', label: SECTION_NAMES.buses, countKey: 'busListings', empty: 'لا توجد باصات حالياً' },
  { key: 'equipment', label: SECTION_NAMES.equipment, countKey: 'equipmentListings', empty: 'لا توجد معدات حالياً' },
  { key: 'part', label: SECTION_NAMES.parts, countKey: 'spareParts', empty: 'لا توجد قطع غيار حالياً' },
  { key: 'service', label: SECTION_NAMES.services, countKey: 'carServices', empty: 'لا توجد خدمات حالياً' },
]

/** How many ads the seller shows, and in how many sections. An operator card counts as both. */
export function sellerTotals(counts: PublicProfileCounts): { ads: number; sections: number } {
  const shown = [...SELLER_SECTIONS.map(({ countKey }) => counts[countKey] ?? 0), counts.operatorListings ?? 0]
  return {
    ads: shown.reduce((sum, count) => sum + count, 0),
    sections: shown.filter((count) => count > 0).length,
  }
}
