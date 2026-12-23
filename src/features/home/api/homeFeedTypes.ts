import type { Fields } from '../../../utils/fields'

/**
 * The home's contract, as the server sends it (backend
 * apps/api/src/home-feed/api/home-feed.contract.ts). Field names match the
 * server exactly; the card itself is the section's own list row, so the
 * section's existing card mapper draws it.
 */
export const HOME_FEED_CONTRACT_VERSION = 2

export const HOME_FEED_SECTIONS = ['all', 'cars', 'buses', 'equipment', 'parts', 'services', 'operators'] as const
export type HomeFeedSection = (typeof HOME_FEED_SECTIONS)[number]

export const HOME_FEED_ENTITY_TYPES = ['CAR', 'BUS', 'EQUIPMENT', 'PART', 'SERVICE', 'OPERATOR'] as const
export type HomeFeedEntityType = (typeof HOME_FEED_ENTITY_TYPES)[number]

export type HomeFeedCard = Fields

/** One listing, ready to draw. The same in the list and in the modules. */
export interface HomeFeedListing {
  /** The type and the id, e.g. CAR:123. */
  key: string
  entityType: HomeFeedEntityType
  id: string
  card: HomeFeedCard
}

/** The server also says how large to draw it, for the apps before this one. Here every card is large. */
export interface HomeFeedCardItem extends HomeFeedListing {
  kind: 'card'
}

/** The parts of the home above the list. Their listings never come in the list as well. */
export interface HomeFeedModules {
  nearbyServices: HomeFeedListing[]
  quickPicks: HomeFeedListing[]
  operators: HomeFeedListing[]
  /** How many of the best operators available for work are connected now. */
  operatorsOnline: number
}

export const HOME_FEED_LOCATION_SOURCES = ['manual', 'gps', 'profile', 'none'] as const
export type HomeFeedLocationSource = (typeof HOME_FEED_LOCATION_SOURCES)[number]

export interface HomeFeedLocation {
  source: HomeFeedLocationSource
  governorateId: number | null
  governorateName: string | null
  wilayaId: number | null
  wilayaName: string | null
  /** The phone is too far from every wilaya. Missing when it is not, and from a server that can't tell. */
  outsideServiceArea?: true
}

export interface HomeFeedPage {
  contractVersion: typeof HOME_FEED_CONTRACT_VERSION
  sessionId: string | null
  generatedAt: string
  section: HomeFeedSection
  location: HomeFeedLocation
  /** On page one of "all". Null on every other page, or when the server could not read them. */
  modules: HomeFeedModules | null
  items: HomeFeedCardItem[]
  nextCursor: string | null
  hasMore: boolean
}

export interface HomeFeedNewCount {
  count: number
  /** The server stopped counting at its cap ("99+"). */
  capped: boolean
}

/** Where to rank "near you" from. Leave empty to let the server use the profile. */
export type HomeFeedLocationParams = { wilayaId: number } | { lat: number; lng: number } | undefined
