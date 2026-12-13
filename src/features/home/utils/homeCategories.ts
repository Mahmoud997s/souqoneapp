import type { HomeFeedSection } from '../api/homeFeedTypes'

/**
 * The smart home's categories (approved prototype, Dec 12): the same seven
 * entries draw the page grid and the header tabs it folds into. A tile with a
 * section filters the feed; tapping the open section again goes back to all.
 * The operators tile opens the operators page and "browse all" opens search.
 */
export interface SmartHomeCategory {
  id: string
  label: string
  /** MaterialCommunityIcons name, as in the prototype. */
  icon: 'car-sports' | 'car-wrench' | 'car-cog' | 'excavator' | 'bus-side' | 'account-hard-hat' | 'grid-large'
  section: Exclude<HomeFeedSection, 'all'> | null
  route: string | null
  isAction?: boolean
}

export const SMART_HOME_CATEGORIES: readonly SmartHomeCategory[] = [
  { id: 'cars', label: 'سيارات', icon: 'car-sports', section: 'cars', route: null },
  { id: 'services', label: 'خدمات', icon: 'car-wrench', section: 'services', route: null },
  { id: 'parts', label: 'قطع غيار', icon: 'car-cog', section: 'parts', route: null },
  { id: 'equipment', label: 'معدات', icon: 'excavator', section: 'equipment', route: null },
  { id: 'buses', label: 'حافلات', icon: 'bus-side', section: 'buses', route: null },
  { id: 'operators', label: 'المشغلين', icon: 'account-hard-hat', section: null, route: '/equipment/operators/browse' },
  { id: 'browse', label: 'تصفح الكل', icon: 'grid-large', section: null, route: '/(tabs)/search', isAction: true },
] as const

export type SmartHomeCategoryAction =
  | { kind: 'section'; section: HomeFeedSection }
  | { kind: 'route'; route: string }

/** What a tap on a tile or tab does, given the open section. */
export function resolveCategoryTap(category: SmartHomeCategory, current: HomeFeedSection): SmartHomeCategoryAction {
  if (category.section) {
    return { kind: 'section', section: current === category.section ? 'all' : category.section }
  }
  return { kind: 'route', route: category.route ?? '/(tabs)/search' }
}

/** The tile or tab that shows as selected for a section, if any. */
export function activeCategoryId(section: HomeFeedSection): string | null {
  return SMART_HOME_CATEGORIES.find((c) => c.section === section)?.id ?? null
}
