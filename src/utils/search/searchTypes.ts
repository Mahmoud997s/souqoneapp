import type { Ionicons } from '@expo/vector-icons'
import { SECTION_NAMES } from '../../constants/sectionNames'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../mappers'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { fieldsOf, textField } from '../fields'

/** A row of the search: the section's own row, with a field that names its type. */
export type SearchHit = object

export interface SearchTypeConfig {
  /** Tab id used by the tabs, the `category` URL param and the active-filter chip. */
  tabId: string
  /** Arabic label shown on the tab and on the category chip. */
  label: string
  icon: keyof typeof Ionicons.glyphMap
  /** Raw type values a search hit may carry for this vertical (lower-case). */
  aliases: readonly string[]
  /** Maps a backend search document to the card's input shape (same mapper as browse). */
  mapHit: (item: SearchHit) => UnifiedCardItem
  /** Mirrors backend FILTER_SUPPORT for this index. */
  supportsCondition: boolean
  supportsDealType: boolean
  /** Operators only: the owner's "available for work" switch. */
  supportsAvailableNow: boolean
}

/**
 * The searchable verticals (D-451 §2, D-453 §2). One entry per backend `entityType`; jobs are
 * deliberately absent. Order here is the tab order after «الكل».
 */
export const SEARCH_TYPES = {
  listings: {
    tabId: 'cars',
    label: SECTION_NAMES.cars,
    icon: 'car-sport-outline',
    aliases: ['car', 'cars', 'listing', 'listings'],
    mapHit: mapListingToCard,
    supportsCondition: true,
    supportsDealType: true,
    supportsAvailableNow: false,
  },
  parts: {
    tabId: 'parts',
    label: SECTION_NAMES.parts,
    icon: 'construct-outline',
    aliases: ['part', 'parts', 'spare_part'],
    mapHit: mapPartToCard,
    supportsCondition: true,
    supportsDealType: false,
    supportsAvailableNow: false,
  },
  buses: {
    tabId: 'buses',
    label: SECTION_NAMES.buses,
    icon: 'bus-outline',
    aliases: ['bus', 'buses', 'bus_listing'],
    mapHit: mapBusToCard,
    supportsCondition: false,
    supportsDealType: false,
    supportsAvailableNow: false,
  },
  equipment: {
    tabId: 'equipment',
    label: SECTION_NAMES.equipment,
    icon: 'hardware-chip-outline',
    aliases: ['equipment', 'equipment_listing'],
    mapHit: mapEquipmentToCard,
    supportsCondition: true,
    supportsDealType: true,
    supportsAvailableNow: false,
  },
  services: {
    tabId: 'services',
    label: SECTION_NAMES.services,
    icon: 'hammer-outline',
    aliases: ['service', 'services', 'car_service'],
    mapHit: mapServiceToCard,
    supportsCondition: false,
    supportsDealType: false,
    supportsAvailableNow: false,
  },
  operators: {
    tabId: 'operators',
    label: SECTION_NAMES.operators,
    icon: 'person-outline',
    aliases: ['operator', 'operators'],
    mapHit: mapOperatorToCard,
    supportsCondition: false,
    supportsDealType: false,
    supportsAvailableNow: true,
  },
} as const satisfies Record<string, SearchTypeConfig>

/** Backend search `entityType` values, derived from the registry (no jobs). */
export type SearchEntityType = keyof typeof SEARCH_TYPES

export const SEARCH_ENTITY_TYPES = Object.keys(SEARCH_TYPES) as SearchEntityType[]

export const ALL_SEARCH_TAB_ID = 'all' as const

/** Tab ids: «الكل» plus one per registry entry. */
export type SearchTabId = typeof ALL_SEARCH_TAB_ID | (typeof SEARCH_TYPES)[SearchEntityType]['tabId']

export const ALL_SEARCH_TAB_LABEL = 'الكل'

/** Maps a tab id to its backend entity type; «الكل» maps to undefined (all verticals). */
export function entityTypeForTab(tabId: SearchTabId): SearchEntityType | undefined {
  return SEARCH_ENTITY_TYPES.find((type) => SEARCH_TYPES[type].tabId === tabId)
}

export type SearchFilterKey = 'condition' | 'dealType' | 'availableNow'

const SEARCH_FILTER_SUPPORT_FIELD = {
  condition: 'supportsCondition',
  dealType: 'supportsDealType',
  availableNow: 'supportsAvailableNow',
} as const satisfies Record<SearchFilterKey, keyof SearchTypeConfig>

/**
 * True when the given tab supports the filter (mirrors backend FILTER_SUPPORT). «الكل» offers
 * condition and deal type; «متاح الآن» belongs to the operators tab alone, so «الكل» never sends it.
 */
export function supportsSearchFilter(tabId: SearchTabId, filter: SearchFilterKey): boolean {
  const entityType = entityTypeForTab(tabId)
  if (!entityType) return filter !== 'availableNow'
  return SEARCH_TYPES[entityType][SEARCH_FILTER_SUPPORT_FIELD[filter]]
}

/**
 * Whitelists a deep-link `category` / `entityType` param against the registry.
 * Accepts a tab id (`cars`) or an entity type (`listings`); anything else (e.g. `jobs`) is «الكل».
 */
export function parseSearchTabParam(raw: unknown): SearchTabId {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string' || !value) return ALL_SEARCH_TAB_ID
  for (const type of SEARCH_ENTITY_TYPES) {
    const config = SEARCH_TYPES[type]
    if (value === config.tabId || value === type) return config.tabId
  }
  return ALL_SEARCH_TAB_ID
}

/** The type as the hit writes it. The search's index and its database fallback name the field differently. */
export function searchHitTypeName(hit: SearchHit): string {
  const { _entityType, entityType, type, category } = fieldsOf(hit)
  return textField(_entityType) ?? textField(entityType) ?? textField(type) ?? textField(category) ?? ''
}

/** The hit's section, or null for one the app does not show. */
export function resolveSearchHitType(hit: SearchHit): SearchEntityType | null {
  const name = searchHitTypeName(hit).toLowerCase()
  return SEARCH_ENTITY_TYPES.find((type) => SEARCH_TYPES[type].aliases.some((alias) => alias === name)) ?? null
}
