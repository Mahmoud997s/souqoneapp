import type { HomeFeedEntityType, HomeFeedSection } from '../api/homeFeedTypes'

/**
 * The events the app sends. Favourites, chat and calls are not among them: the server records
 * them itself.
 */
export type FeedEventSource = 'home' | 'home_strip' | 'search' | 'section' | 'favorites' | 'profile' | 'other'

/** The six sections a search or a filter can belong to ("all" is not one). */
export type FeedEventSection = Exclude<HomeFeedSection, 'all'>

/** A card of the row of similar ads under an ad: which serving of the row, and its place in it. */
export interface SimilarRowPlace {
  servingId: string
  position: number
}

type SimilarRowSource = SimilarRowPlace & { source: 'similar' }

export type FeedEventInput =
  | {
      type: 'impression'
      entityType: HomeFeedEntityType
      entityId: string
      source: FeedEventSource
      sessionId: string
      position: number
    }
  | ({ type: 'impression'; entityType: HomeFeedEntityType; entityId: string } & SimilarRowSource)
  | { type: 'open_detail'; entityType: HomeFeedEntityType; entityId: string; source: FeedEventSource }
  | ({ type: 'open_detail'; entityType: HomeFeedEntityType; entityId: string } & SimilarRowSource)
  | { type: 'dwell'; entityType: HomeFeedEntityType; entityId: string; dwellMs: number }
  | { type: 'search'; section: FeedEventSection; query: string }
  | { type: 'filter_apply'; section: FeedEventSection; filters: Record<string, string | number> }

/** What goes on the wire: each event gets a unique id and its time. */
export type FeedEvent = FeedEventInput & { id: string; at: string }

/** The server's limits. */
export const MAX_EVENTS_PER_BATCH = 50
export const MAX_QUEUED_EVENTS = 500
export const MAX_EVENT_AGE_MS = 24 * 60 * 60 * 1000
export const FLUSH_EVERY_MS = 10_000
export const MIN_DWELL_MS = 10_000
export const MAX_DWELL_MS = 24 * 60 * 60 * 1000
export const MAX_POSITION = 10_000
export const MAX_SEARCH_QUERY = 100
