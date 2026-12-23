import AsyncStorage from '@react-native-async-storage/async-storage'
import { removeStoredKeys } from '../../../utils/removeStoredKeys'
import type { HomeFeedPage, HomeFeedSection } from '../api/homeFeedTypes'
import { parseHomeFeedPage } from '../api/parseHomeFeed'

/**
 * P11: the app keeps page one of the home between opens, so the next open
 * draws it at once while the fresh page loads.
 *
 * - One copy per viewer and tab (not per place): it is only shown until the
 *   fresh page arrives.
 * - It is a picture, not a session: its cursor and session are never used
 *   (no "load more", no impressions) and it is never written back to the server.
 * - Dropped when personalization changes, and when the account leaves the phone.
 */
const PREFIX = 'home-feed:snapshot:v3:'
/** Left on phones by earlier versions: copies of an older contract, and the server's answer about a home that was not for everyone. */
const OLD_PREFIXES = ['home-feed:snapshot:v1:', 'home-feed:snapshot:v2:', 'home-feed:last-config:v1:']
/** Older than this, the copy is too far from the live feed to be worth drawing. */
export const HOME_FEED_SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000
/** A copy "saved" further ahead than this means the phone's clock moved, so its age can't be told. */
const CLOCK_SLACK_MS = 60 * 1000
let oldCopiesCleaned = false

async function cleanupOldCopies(): Promise<void> {
  if (oldCopiesCleaned) return
  oldCopiesCleaned = true
  // A failed cleanup leaves an unused copy behind and nothing else.
  for (const prefix of OLD_PREFIXES) await removeStoredKeys(prefix).catch(() => undefined)
}

export interface HomeFeedSnapshot {
  savedAt: number
  page: HomeFeedPage
}

export function homeFeedSnapshotKey(viewer: string, section: HomeFeedSection): string {
  return `${PREFIX}${viewer}:${section}`
}

/** Reads the copy; anything unreadable, for another tab, or too old counts as none. */
export function parseHomeFeedSnapshot(raw: string | null, section: HomeFeedSection, now = Date.now()): HomeFeedSnapshot | null {
  if (!raw) return null
  try {
    const saved: { savedAt?: unknown; page?: unknown } | null = JSON.parse(raw)
    if (typeof saved?.savedAt !== 'number') return null
    if (now - saved.savedAt > HOME_FEED_SNAPSHOT_MAX_AGE_MS || saved.savedAt > now + CLOCK_SLACK_MS) return null
    const page = parseHomeFeedPage(saved.page, section)
    return page.items.length > 0 ? { savedAt: saved.savedAt, page } : null
  } catch {
    return null
  }
}

export async function readHomeFeedSnapshot(viewer: string, section: HomeFeedSection): Promise<HomeFeedSnapshot | null> {
  await cleanupOldCopies()
  try {
    return parseHomeFeedSnapshot(await AsyncStorage.getItem(homeFeedSnapshotKey(viewer, section)), section)
  } catch {
    return null
  }
}

/** Keeps page one for the next open, and gives the copy back; an empty tab is not worth one. */
export function saveHomeFeedSnapshot(viewer: string, section: HomeFeedSection, page: HomeFeedPage, now = Date.now()): HomeFeedSnapshot | null {
  if (page.items.length === 0) return null
  // The copy never reopens a session: no cursor or session id is kept.
  const snapshot = { savedAt: now, page: { ...page, sessionId: null, nextCursor: null, hasMore: false } }
  AsyncStorage.setItem(homeFeedSnapshotKey(viewer, section), JSON.stringify(snapshot)).catch(() => undefined)
  return snapshot
}

/** Drops every tab's copy for this viewer (personalization changed: the order is not theirs any more). */
export async function forgetHomeFeedSnapshots(viewer: string): Promise<void> {
  // The home still opens without the copy, so a phone storage error is not the caller's problem.
  await removeStoredKeys(`${PREFIX}${viewer}:`).catch(() => undefined)
}

/** Drops every viewer's copies, when the account leaves this phone. */
export function forgetAllHomeFeedSnapshots(): Promise<void> {
  return removeStoredKeys(PREFIX)
}
