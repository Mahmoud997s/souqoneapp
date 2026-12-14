import { roundFeedCoordinate } from '../api/homeFeed'
import type { HomeFeedLocationParams, HomeFeedSection } from '../api/homeFeedTypes'

/** Viewer part of every home key: the flag, the ranking and the counts differ per account. */
export function homeViewerKey(userId: string | null | undefined): string {
  return userId ? `u:${userId}` : 'guest'
}

export function homeLocationKey(location: HomeFeedLocationParams): string {
  if (!location) return 'auto'
  if ('wilayaId' in location) return `w:${location.wilayaId}`
  return `p:${roundFeedCoordinate(location.lat)},${roundFeedCoordinate(location.lng)}`
}

export const homeFeedKeys = {
  all: ['home-feed'] as const,
  config: (viewer: string) => ['home-feed', 'config', viewer] as const,
  /** The phone's copy of the server's last answer (first open draws the right home). */
  configMemory: (viewer: string) => ['home-feed', 'config-memory', viewer] as const,
  /** Page one of a tab (the head: the session's start, strips and place). */
  feed: (viewer: string, section: HomeFeedSection, location: string) => ['home-feed', 'feed', viewer, section, location] as const,
  /** The pages after page one, for one session (a new session starts an empty list). */
  feedMore: (viewer: string, section: HomeFeedSection, location: string, session: string) =>
    ['home-feed', 'feed', viewer, section, location, 'more', session] as const,
  /** The phone's copy of page one from the last open (P11). */
  feedSnapshot: (viewer: string, section: HomeFeedSection) => ['home-feed', 'feed', viewer, section, 'snapshot'] as const,
  newCount: (viewer: string, section: HomeFeedSection, since: string | null) =>
    ['home-feed', 'new-count', viewer, section, since ?? ''] as const,
  personalization: (viewer: string) => ['home-feed', 'personalization', viewer] as const,
}
