import type { HomeFeedLocationParams, HomeFeedSection } from '../api/homeFeedTypes'

/** Viewer part of every home key: the flag, the ranking and the counts differ per account. */
export function homeViewerKey(userId: string | null | undefined): string {
  return userId ? `u:${userId}` : 'guest'
}

export function homeLocationKey(location: HomeFeedLocationParams): string {
  if (!location) return 'auto'
  if ('wilayaId' in location) return `w:${location.wilayaId}`
  return `p:${location.lat.toFixed(3)},${location.lng.toFixed(3)}`
}

export const homeFeedKeys = {
  all: ['home-feed'] as const,
  config: (viewer: string) => ['home-feed', 'config', viewer] as const,
  feed: (viewer: string, section: HomeFeedSection, location: string) => ['home-feed', 'feed', viewer, section, location] as const,
  newCount: (viewer: string, section: HomeFeedSection, since: string | null) =>
    ['home-feed', 'new-count', viewer, section, since ?? ''] as const,
}
