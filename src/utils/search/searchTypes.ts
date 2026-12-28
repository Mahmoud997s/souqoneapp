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
  /** The section's id in the app, also accepted as a link's `category`. */
  tabId: string
  /** Raw type values a search hit may carry for this section (lower-case). */
  aliases: readonly string[]
  /** Maps a search document to the card's input shape (same mapper as browse). */
  mapHit: (item: SearchHit) => UnifiedCardItem
}

/** The searchable sections, one entry per backend `entityType`; jobs are deliberately absent. */
export const SEARCH_TYPES = {
  listings: {
    tabId: 'cars',
    aliases: ['car', 'cars', 'listing', 'listings'],
    mapHit: mapListingToCard,
  },
  parts: {
    tabId: 'parts',
    aliases: ['part', 'parts', 'spare_part'],
    mapHit: mapPartToCard,
  },
  buses: {
    tabId: 'buses',
    aliases: ['bus', 'buses', 'bus_listing'],
    mapHit: mapBusToCard,
  },
  equipment: {
    tabId: 'equipment',
    aliases: ['equipment', 'equipment_listing'],
    mapHit: mapEquipmentToCard,
  },
  services: {
    tabId: 'services',
    aliases: ['service', 'services', 'car_service'],
    mapHit: mapServiceToCard,
  },
  operators: {
    tabId: 'operators',
    aliases: ['operator', 'operators'],
    mapHit: mapOperatorToCard,
  },
} as const satisfies Record<string, SearchTypeConfig>

/** Backend search `entityType` values, derived from the registry (no jobs). */
export type SearchEntityType = keyof typeof SEARCH_TYPES

export const SEARCH_ENTITY_TYPES = Object.keys(SEARCH_TYPES) as SearchEntityType[]

/** A name from outside the app, checked before it is used as a type. */
export function isSearchEntityType(name: unknown): name is SearchEntityType {
  return typeof name === 'string' && Object.hasOwn(SEARCH_TYPES, name)
}

export const ALL_SEARCH_TAB_ID = 'all' as const

/** «all» plus one per registry entry. */
export type SearchTabId = typeof ALL_SEARCH_TAB_ID | (typeof SEARCH_TYPES)[SearchEntityType]['tabId']

/** Maps a tab id to its backend entity type; «all» maps to undefined (every section). */
export function entityTypeForTab(tabId: SearchTabId): SearchEntityType | undefined {
  return SEARCH_ENTITY_TYPES.find((type) => SEARCH_TYPES[type].tabId === tabId)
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
