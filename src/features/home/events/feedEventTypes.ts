import type { HomeFeedEntityType, HomeFeedSection } from '../api/homeFeedTypes'

/**
 * Events the app sends to POST /api/v1/events (API contract section 7).
 * Favourites, chat and calls are not sent: the server records them itself (R4).
 */
export type FeedEventSource = 'home' | 'home_strip' | 'search' | 'section' | 'favorites' | 'profile' | 'other'

/** The six sections a search or a filter can belong to ("all" is not one). */
export type FeedEventSection = Exclude<HomeFeedSection, 'all'>

export type FeedEventInput =
  | {
      type: 'impression'
      entityType: HomeFeedEntityType
      entityId: string
      source: FeedEventSource
      sessionId: string
      position: number
    }
  | { type: 'open_detail'; entityType: HomeFeedEntityType; entityId: string; source: FeedEventSource }
  | { type: 'dwell'; entityType: HomeFeedEntityType; entityId: string; dwellMs: number }
  | { type: 'search'; section: FeedEventSection; query: string }
  | { type: 'filter_apply'; section: FeedEventSection; filters: Record<string, string | number> }

/** What goes on the wire: each event gets a unique id (G21) and its time. */
export type FeedEvent = FeedEventInput & { id: string; at: string }

/** Contract limits. */
export const MAX_EVENTS_PER_BATCH = 50
export const MAX_QUEUED_EVENTS = 500
export const MAX_EVENT_AGE_MS = 24 * 60 * 60 * 1000
export const FLUSH_EVERY_MS = 10_000
export const MIN_DWELL_MS = 10_000
export const MAX_DWELL_MS = 24 * 60 * 60 * 1000
export const MAX_POSITION = 10_000
export const MAX_SEARCH_QUERY = 100
