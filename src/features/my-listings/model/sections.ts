import type { ComponentProps } from 'react'
import type { MaterialCommunityIcons } from '@expo/vector-icons'
import { LISTING_STATUS_LABELS } from '../../../constants/listingStatus'
import { getDealTypeOptions, type DealType } from '../../../constants/options/dealType'
import { SECTION_NAMES } from '../../../constants/sectionNames'
import type { MyListingEntityType, MyListingStatus, MySection } from '../../../types/my-listings.types'

interface SectionLook {
  entityType: MyListingEntityType
  icon: ComponentProps<typeof MaterialCommunityIcons>['name']
}

/** The sections of my listings, in the order the page shows them. */
export const MY_SECTIONS: Record<MySection, SectionLook> = {
  cars: { entityType: 'car', icon: 'car-sports' },
  buses: { entityType: 'bus', icon: 'bus' },
  equipment: { entityType: 'equipment', icon: 'wrench' },
  parts: { entityType: 'part', icon: 'cog' },
  services: { entityType: 'service', icon: 'car-wrench' },
  operators: { entityType: 'operator', icon: 'account-hard-hat' },
}

export const MY_SECTION_KEYS = Object.keys(MY_SECTIONS) as MySection[]

export type CategoryKey = 'all' | MySection
export type StatusKey = 'all' | MyListingStatus
export type DealKey = 'all' | DealType

export const STATUS_PILLS: readonly { key: StatusKey; label: string }[] = [
  { key: 'all', label: 'كل الحالات' },
  ...(Object.keys(LISTING_STATUS_LABELS) as MyListingStatus[]).map((key) => ({ key, label: LISTING_STATUS_LABELS[key] })),
]

/** Services and operators are not sold or rented, so they have no choice of deal. */
export function dealPillsOf(category: CategoryKey): readonly { key: DealKey; label: string }[] | null {
  if (category === 'all' || category === 'services' || category === 'operators') return null
  return [{ key: 'all', label: 'الكل' }, ...getDealTypeOptions(category).map(({ value, label }) => ({ key: value, label }))]
}

export function categoryLabel(category: CategoryKey): string {
  return category === 'all' ? 'الكل' : SECTION_NAMES[category]
}
