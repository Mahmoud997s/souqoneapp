import type { HomeFeedCardItem, HomeFeedEntityType } from '../api/homeFeedTypes'
import type { HomeRow } from '../utils/buildHomeRows'
import { MAX_POSITION, type FeedEventInput, type FeedEventSource } from './feedEventTypes'

/**
 * Impressions (plan 6.4, contract section 7): a card counts once per feed
 * session, after half of it has been on screen for a second.
 *
 * The feed list reports its rows that meet that rule. A card in a row counts
 * straight away. A slider row also has to report which of its cards are on
 * screen sideways (its own list applies the same rule), and its cards count
 * only while the row itself is on screen.
 */
export interface ImpressionEntry {
  entityType: HomeFeedEntityType
  id: string
  position: number
  source: FeedEventSource
}

type Track = (event: FeedEventInput) => void

export interface HomeImpressionTracker {
  /** The feed's session; a new session counts every card again. */
  setSession(sessionId: string | null): void
  /** The rows of the feed list that are on screen now. */
  setVisibleRows(rows: readonly HomeRow[], positions: ReadonlyMap<string, number>): void
  /** The cards of one slider row that are on screen sideways now. */
  setSliderCards(rowKey: string, entries: readonly ImpressionEntry[]): void
}

const cardKey = (entityType: string, id: string) => `${entityType}:${id}`

const feedEntry = (item: HomeFeedCardItem, positions: ReadonlyMap<string, number>): ImpressionEntry => ({
  entityType: item.entityType,
  id: item.id,
  position: positions.get(item.key) ?? 0,
  source: 'home',
})

export function createHomeImpressionTracker(track: Track): HomeImpressionTracker {
  let sessionId: string | null = null
  let seen = new Set<string>()
  let visibleRows = new Set<string>()
  const sliders = new Map<string, readonly ImpressionEntry[]>()

  const impress = (entry: ImpressionEntry) => {
    if (!sessionId) return
    const key = cardKey(entry.entityType, entry.id)
    if (seen.has(key)) return
    seen.add(key)
    track({
      type: 'impression',
      entityType: entry.entityType,
      entityId: entry.id,
      source: entry.source,
      sessionId,
      position: Math.min(Math.max(0, Math.round(entry.position)), MAX_POSITION),
    })
  }

  return {
    setSession(next) {
      if (next === sessionId) return
      sessionId = next
      seen = new Set()
      sliders.clear()
    },

    setVisibleRows(rows, positions) {
      const nextVisible = new Set<string>()
      for (const row of rows) {
        nextVisible.add(row.key)
        if (row.type === 'large' || row.type === 'operator') {
          impress(feedEntry(row.item, positions))
        } else if (row.type === 'pair') {
          for (const item of row.items) impress(feedEntry(item, positions))
        } else if (row.type === 'strip' || row.type === 'operators') {
          if (!visibleRows.has(row.key)) sliders.get(row.key)?.forEach(impress)
        }
      }
      visibleRows = nextVisible
    },

    setSliderCards(rowKey, entries) {
      sliders.set(rowKey, entries)
      if (visibleRows.has(rowKey)) entries.forEach(impress)
    },
  }
}

/**
 * Each card's place in the feed, counted in the order the cards come. A server
 * strip's cards are counted inside their strip. Listings let go at the top (P9)
 * still count, so a card keeps its place: `droppedAtGap` is how many stood
 * where the gap row is.
 */
export function feedPositions(rows: readonly HomeRow[], droppedAtGap = 0): Map<string, number> {
  const positions = new Map<string, number>()
  let next = 0
  for (const row of rows) {
    if (row.type === 'gap') next += droppedAtGap
    else if (row.type === 'large' || row.type === 'operator') positions.set(row.item.key, next++)
    else if (row.type === 'pair' || row.type === 'operators') row.items.forEach((item) => positions.set(item.key, next++))
  }
  return positions
}
