import { MaterialCommunityIcons } from '@expo/vector-icons'
import type { SectionId } from './sectionNames'
import type { MyListingEntityType, MyListingItem } from '../types/my-listings.types'

export interface ListingSectionConfig {
  entityType: MyListingEntityType
  icon: keyof typeof MaterialCommunityIcons.glyphMap
  categoryId: SectionId
}

export const MY_LISTINGS_SECTIONS_CONFIG: readonly ListingSectionConfig[] = [
  {
    entityType: 'car',
    icon: 'car-sports',
    categoryId: 'cars',
  },
  {
    entityType: 'bus',
    icon: 'bus',
    categoryId: 'buses',
  },
  {
    entityType: 'equipment',
    icon: 'wrench',
    categoryId: 'equipment',
  },
  {
    entityType: 'part',
    icon: 'cog',
    categoryId: 'parts',
  },
  {
    entityType: 'service',
    icon: 'car-wrench',
    categoryId: 'services',
  },
  {
    entityType: 'operator',
    icon: 'account-hard-hat',
    categoryId: 'operators',
  },
] as const

export interface GroupedSectionData {
  config: ListingSectionConfig
  items: MyListingItem[]
}
