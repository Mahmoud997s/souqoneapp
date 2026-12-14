/**
 * Smart home contract v1, as the server sends it (backend
 * apps/api/src/home-feed/api/home-feed.contract.ts). Field names match the
 * server exactly; the card itself is the section's own list row, so the
 * section's existing card mapper draws it.
 */

export const HOME_FEED_CONTRACT_VERSION = 1

export const HOME_FEED_SECTIONS = ['all', 'cars', 'buses', 'equipment', 'parts', 'services', 'operators'] as const
export type HomeFeedSection = (typeof HOME_FEED_SECTIONS)[number]

export const HOME_FEED_ENTITY_TYPES = ['CAR', 'BUS', 'EQUIPMENT', 'PART', 'SERVICE', 'OPERATOR'] as const
export type HomeFeedEntityType = (typeof HOME_FEED_ENTITY_TYPES)[number]

export type HomeFeedCard = Record<string, unknown>

export interface HomeFeedCardItem {
  key: string
  kind: 'card'
  layout: 'large' | 'small'
  entityType: HomeFeedEntityType
  id: string
  card: HomeFeedCard
}

export interface HomeFeedStripEntry {
  entityType: HomeFeedEntityType
  id: string
  card: HomeFeedCard
}

export interface HomeFeedStripItem {
  key: string
  kind: 'strip'
  strip: {
    type: 'nearby_services' | 'quick_picks'
    title: string
    items: HomeFeedStripEntry[]
    seeAll?: Record<string, unknown>
  }
}

export type HomeFeedItem = HomeFeedCardItem | HomeFeedStripItem

export type HomeFeedLocationSource = 'manual' | 'gps' | 'profile' | 'none'

export interface HomeFeedLocation {
  source: HomeFeedLocationSource
  governorateId: number | null
  governorateName: string | null
  wilayaId: number | null
  wilayaName: string | null
}

export interface HomeFeedPage {
  contractVersion: number
  sessionId: string | null
  generatedAt: string
  section: HomeFeedSection
  personalized: boolean
  location: HomeFeedLocation
  items: HomeFeedItem[]
  nextCursor: string | null
  hasMore: boolean
}

export interface HomeFeedNewCount {
  count: number
  capped: boolean
  checkedAt: string
}

export interface HomeFeedConfig {
  enabled: boolean
}

/** Where to rank "near you" from. Leave empty to let the server use the profile. */
export type HomeFeedLocationParams = { wilayaId: number } | { lat: number; lng: number } | undefined
