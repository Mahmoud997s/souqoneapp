import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  HOME_FEED_SNAPSHOT_MAX_AGE_MS,
  forgetHomeFeedSnapshots,
  homeFeedSnapshotKey,
  parseHomeFeedSnapshot,
  readHomeFeedSnapshot,
  saveHomeFeedSnapshot,
} from '../utils/homeFeedSnapshot'
import { card, page } from './fixtures'

const NOW = Date.parse('2026-12-14T08:00:00Z')
const one = page([card('1', 'large')])

beforeEach(() => AsyncStorage.clear())

describe('home page-one copy (P11)', () => {
  it('reads only a whole page of the same tab, not too old and not empty', () => {
    const raw = (p: unknown, savedAt = NOW) => JSON.stringify({ savedAt, page: p })
    expect(parseHomeFeedSnapshot(raw(one), 'all', NOW)?.page.items).toHaveLength(1)
    expect(parseHomeFeedSnapshot(raw(one), 'cars', NOW)).toBeNull()
    expect(parseHomeFeedSnapshot(raw(one, NOW - HOME_FEED_SNAPSHOT_MAX_AGE_MS - 1), 'all', NOW)).toBeNull()
    expect(parseHomeFeedSnapshot(raw(one, NOW + 3_600_000), 'all', NOW)).toBeNull()
    expect(parseHomeFeedSnapshot(raw(page([])), 'all', NOW)).toBeNull()
    expect(parseHomeFeedSnapshot(raw({ ...one, items: 'x' }), 'all', NOW)).toBeNull()
    expect(parseHomeFeedSnapshot(raw({ ...one, contractVersion: 1 }), 'all', NOW)).toBeNull()
    expect(parseHomeFeedSnapshot('{', 'all', NOW)).toBeNull()
    expect(parseHomeFeedSnapshot(null, 'all', NOW)).toBeNull()
  })

  it('keeps no session or cursor, and nothing for an empty page', async () => {
    saveHomeFeedSnapshot('u:1', 'all', page([card('1', 'large')], { sessionId: 's', nextCursor: 'c', hasMore: true }), NOW)
    saveHomeFeedSnapshot('u:1', 'cars', page([], { section: 'cars' }), NOW)
    await new Promise((r) => setImmediate(r))
    const stored = JSON.parse((await AsyncStorage.getItem(homeFeedSnapshotKey('u:1', 'all')))!)
    expect(stored.page).toMatchObject({ sessionId: null, nextCursor: null, hasMore: false })
    expect(await AsyncStorage.getItem(homeFeedSnapshotKey('u:1', 'cars'))).toBeNull()
  })

  it('forgets every tab of one viewer only (personalization changed)', async () => {
    saveHomeFeedSnapshot('u:1', 'all', one)
    saveHomeFeedSnapshot('u:1', 'cars', page([card('2', 'large')], { section: 'cars' }))
    saveHomeFeedSnapshot('u:2', 'all', one)
    await new Promise((r) => setImmediate(r))
    await forgetHomeFeedSnapshots('u:1')
    expect(await readHomeFeedSnapshot('u:1', 'all')).toBeNull()
    expect(await readHomeFeedSnapshot('u:1', 'cars')).toBeNull()
    expect(await readHomeFeedSnapshot('u:2', 'all')).not.toBeNull()
  })
})
