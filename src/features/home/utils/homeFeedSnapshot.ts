import AsyncStorage from '@react-native-async-storage/async-storage'
import type { HomeFeedPage, HomeFeedSection } from '../api/homeFeedTypes'

/**
 * P11: the app keeps page one of the home between opens, so the next open
 * draws it at once while the fresh page loads.
 *
 * - One copy per viewer and tab (not per place): it is only shown until the
 *   fresh page arrives.
 * - It is a picture, not a session: its cursor and session are never used
 *   (no "load more", no impressions) and it is never written back to the server.
 * - Only while the new home's flag is on (the hook that reads and writes it
 *   is off otherwise), and dropped when personalization changes.
 */
const V1_PREFIX = 'home-feed:snapshot:v1:'
const PREFIX = 'home-feed:snapshot:v2:'
/** Older than this, the copy is too far from the live feed to be worth drawing. */
export const HOME_FEED_SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000
let v1Cleaned = false

async function cleanupLegacySnapshots(): Promise<void> {
  if (v1Cleaned) return
  v1Cleaned = true
  try {
    const keys = await AsyncStorage.getAllKeys()
    const legacy = keys.filter((k) => k.startsWith(V1_PREFIX))
    if (legacy.length > 0) await AsyncStorage.multiRemove(legacy)
  } catch {
    // ignore cleanup failure
  }
}

export interface HomeFeedSnapshot {
  savedAt: number
  page: HomeFeedPage
}

export function homeFeedSnapshotKey(viewer: string, section: HomeFeedSection): string {
  return `${PREFIX}${viewer}:${section}`
}

function isPage(value: unknown, section: HomeFeedSection): value is HomeFeedPage {
  const p = value as HomeFeedPage | null
  return (
    !!p &&
    typeof p === 'object' &&
    p.section === section &&
    typeof p.generatedAt === 'string' &&
    Array.isArray(p.items) &&
    typeof p.location === 'object' &&
    p.location !== null
  )
}

/** Reads the copy; anything unreadable, for another tab, or too old counts as none. */
export function parseHomeFeedSnapshot(raw: string | null, section: HomeFeedSection, now = Date.now()): HomeFeedSnapshot | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<HomeFeedSnapshot>
    if (typeof parsed.savedAt !== 'number' || !isPage(parsed.page, section)) return null
    if (now - parsed.savedAt > HOME_FEED_SNAPSHOT_MAX_AGE_MS || parsed.savedAt > now + 60_000) return null
    if (parsed.page.items.length === 0) return null
    return { savedAt: parsed.savedAt, page: parsed.page }
  } catch {
    return null
  }
}

export async function readHomeFeedSnapshot(viewer: string, section: HomeFeedSection): Promise<HomeFeedSnapshot | null> {
  await cleanupLegacySnapshots()
  try {
    return parseHomeFeedSnapshot(await AsyncStorage.getItem(homeFeedSnapshotKey(viewer, section)), section)
  } catch {
    return null
  }
}

export function saveHomeFeedSnapshot(viewer: string, section: HomeFeedSection, page: HomeFeedPage, now = Date.now()): void {
  if (page.items.length === 0) return
  // The copy never reopens a session: no cursor or session id is kept.
  const copy: HomeFeedPage = { ...page, sessionId: null, nextCursor: null, hasMore: false }
  const snapshot: HomeFeedSnapshot = { savedAt: now, page: copy }
  AsyncStorage.setItem(homeFeedSnapshotKey(viewer, section), JSON.stringify(snapshot)).catch(() => {})
}

async function removeSnapshots(prefix: string): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix))
  if (keys.length > 0) await AsyncStorage.multiRemove(keys)
}

/** Drops every tab's copy for this viewer (personalization changed: the order is not theirs any more). */
export async function forgetHomeFeedSnapshots(viewer: string): Promise<void> {
  // The home still opens without the copy, so a phone storage error is not the caller's problem.
  await removeSnapshots(`${PREFIX}${viewer}:`).catch(() => undefined)
}

/** Drops every viewer's copies, when the account leaves this phone. */
export function forgetAllHomeFeedSnapshots(): Promise<void> {
  return removeSnapshots(PREFIX)
}
