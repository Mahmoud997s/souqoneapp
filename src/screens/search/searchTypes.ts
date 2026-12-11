import React from 'react'
import type { Ionicons } from '@expo/vector-icons'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { PartCard } from '../../components/parts/PartCard'
import { ServiceCard } from '../../components/services/ServiceCard'
import { OperatorCard } from '../../components/cards/OperatorCard'
import { type GlassSupport } from '../../components/navigation/glassSupport'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'

/**
 * A raw search hit (flat Meilisearch document or DB fallback row).
 * Untyped until Part 2 maps hits through the browse mappers (D-450 R5).
 */
export type SearchHit = any

export interface SearchCardRenderProps {
  item: SearchHit
  onPress: () => void
  glassSupport?: GlassSupport
  windowWidth: number
  /** Search results hide the seller's photo and name (stage 3 card look). */
  hideSeller?: boolean
}

export interface SearchTypeConfig {
  /** Tab id used by the tabs, the `category` URL param and the active-filter chip. */
  tabId: string
  /** Arabic label shown on the tab and on the category chip. */
  label: string
  icon: keyof typeof Ionicons.glyphMap
  /** Raw type values a search hit may carry for this vertical (lower-case). */
  aliases: readonly string[]
  /** Maps a backend search document to the card's input shape (same mapper as browse). */
  mapHit: (item: SearchHit) => SearchHit
  /** Mirrors backend FILTER_SUPPORT for this index. */
  supportsCondition: boolean
  supportsListingType: boolean
  renderCard: (props: SearchCardRenderProps) => React.ReactElement
  detailRoute: (id: string) => string
}

/**
 * The searchable verticals (D-451 §2, D-453 §2). One entry per backend `entityType`; jobs are
 * deliberately absent. Order here is the tab order after «الكل».
 */
export const SEARCH_TYPES = {
  listings: {
    tabId: 'cars',
    label: 'سيارات',
    icon: 'car-sport-outline',
    aliases: ['car', 'cars', 'listing', 'listings'],
    mapHit: mapListingToCard,
    supportsCondition: true,
    supportsListingType: true,
    renderCard: ({ item, onPress, glassSupport, hideSeller }) =>
      React.createElement(CarCard, { item, onPress, fullWidth: true, glassSupport, hideSeller }),
    detailRoute: (id) => `/cars/${id}`,
  },
  parts: {
    tabId: 'parts',
    label: 'قطع غيار',
    icon: 'construct-outline',
    aliases: ['part', 'parts', 'spare_part'],
    mapHit: mapPartToCard,
    supportsCondition: true,
    supportsListingType: false,
    renderCard: ({ item, onPress, glassSupport, hideSeller }) =>
      React.createElement(PartCard, { item, onPress, fullWidth: true, glassSupport, hideSeller }),
    detailRoute: (id) => `/parts/${id}`,
  },
  buses: {
    tabId: 'buses',
    label: 'باصات',
    icon: 'bus-outline',
    aliases: ['bus', 'buses', 'bus_listing'],
    mapHit: mapBusToCard,
    supportsCondition: false,
    supportsListingType: false,
    renderCard: ({ item, onPress, glassSupport, hideSeller }) =>
      React.createElement(BusCard, { item, onPress, fullWidth: true, glassSupport, hideSeller }),
    detailRoute: (id) => `/buses/${id}`,
  },
  equipment: {
    tabId: 'equipment',
    label: 'معدات ثقيلة',
    icon: 'hardware-chip-outline',
    aliases: ['equipment', 'equipment_listing'],
    mapHit: mapEquipmentToCard,
    supportsCondition: true,
    supportsListingType: true,
    renderCard: ({ item, onPress, glassSupport, hideSeller }) =>
      React.createElement(EquipCard, { item, onPress, fullWidth: true, glassSupport, hideSeller }),
    detailRoute: (id) => `/equipment/${id}`,
  },
  services: {
    tabId: 'services',
    label: 'خدمات',
    icon: 'hammer-outline',
    aliases: ['service', 'services', 'car_service'],
    mapHit: mapServiceToCard,
    supportsCondition: false,
    supportsListingType: false,
    renderCard: ({ item, onPress, glassSupport, hideSeller }) =>
      React.createElement(ServiceCard, { item, onPress, fullWidth: true, glassSupport, hideSeller }),
    detailRoute: (id) => `/services/${id}`,
  },
  operators: {
    tabId: 'operators',
    label: 'مشغّلين',
    icon: 'person-outline',
    aliases: ['operator', 'operators'],
    mapHit: mapOperatorToCard,
    supportsCondition: false,
    supportsListingType: false,
    renderCard: ({ item, onPress }) =>
      React.createElement(OperatorCard, { item, onPress, fullWidth: true }),
    detailRoute: (id) => `/equipment/operators/${id}`,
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

/** True when the given tab supports the filter (mirrors backend FILTER_SUPPORT; «الكل» supports both). */
export function supportsSearchFilter(tabId: SearchTabId, filter: 'condition' | 'listingType'): boolean {
  const entityType = entityTypeForTab(tabId)
  if (!entityType) return true
  return filter === 'condition'
    ? SEARCH_TYPES[entityType].supportsCondition
    : SEARCH_TYPES[entityType].supportsListingType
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

/** Resolves the registry entry of a raw hit from its type fields (today's normalisation), or null. */
export function resolveSearchHitType(item: SearchHit): SearchEntityType | null {
  if (!item) return null
  const raw = String(
    item._entityType ||
    item.entityType ||
    item.type ||
    item.category ||
    item.raw?._entityType ||
    item.raw?.entityType ||
    item.raw?.category ||
    ''
  ).toLowerCase()
  return SEARCH_ENTITY_TYPES.find((type) => (SEARCH_TYPES[type].aliases as readonly string[]).includes(raw)) ?? null
}

/** Stable list key `${entityType}:${id}`; hits of unknown type fall back to `unknown:${id}`. */
export function searchHitKey(item: SearchHit): string {
  const type = resolveSearchHitType(item) ?? 'unknown'
  return `${type}:${String(item?.id ?? item?._id ?? '')}`
}

/** Merges result pages, keeping the first occurrence of each `${entityType}:${id}` key. */
export function dedupeSearchHits(items: readonly SearchHit[]): SearchHit[] {
  const seen = new Set<string>()
  const out: SearchHit[] = []
  for (const item of items) {
    if (!item) continue
    const key = searchHitKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}
