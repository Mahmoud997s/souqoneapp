import type { MaterialCommunityIcons } from '@expo/vector-icons'

/**
 * The home's sections, in the order both homes show them. Each entry opens its
 * own page: the five sections open their landing pages, the operators entry the
 * operators page, and "browse all" the search tab. The old home's grid and the
 * smart home's grid and header tabs all read this one list.
 */
export interface HomeCategoryItem {
  id: string
  label: string
  route: string
  icon: keyof typeof MaterialCommunityIcons.glyphMap
  isAction?: boolean
}

export const HOME_CATEGORIES: readonly HomeCategoryItem[] = [
  { id: 'cars', label: 'سيارات', route: '/cars', icon: 'car-sports' },
  { id: 'services', label: 'خدمات', route: '/services', icon: 'car-wrench' },
  { id: 'parts', label: 'قطع غيار', route: '/parts', icon: 'car-cog' },
  { id: 'equipment', label: 'معدات', route: '/equipment', icon: 'excavator' },
  { id: 'buses', label: 'حافلات', route: '/buses', icon: 'bus-side' },
  { id: 'operators', label: 'المشغلين', route: '/equipment/operators/browse', icon: 'account-hard-hat' },
  { id: 'browse', label: 'تصفح الكل', route: '/(tabs)/search', icon: 'grid-large', isAction: true },
]
