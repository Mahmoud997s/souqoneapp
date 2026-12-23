import type { HomeFeedCardItem, HomeFeedListing, HomeFeedModules } from '../api/homeFeedTypes'

/** The modules drawn as a slider of listing photos. */
export type HomeStripName = 'quickPicks' | 'nearbyServices'

/**
 * Rows the home list draws (plan 6.1). One FlashList row type each, so
 * getItemType can recycle a row only into a row of the same shape.
 */
export type HomeRow =
  | { type: 'large'; key: string; item: HomeFeedCardItem }
  /** G3: the listing the user just published, on top of their own home. */
  | { type: 'own'; key: string; item: HomeFeedCardItem }
  | { type: 'operator'; key: string; item: HomeFeedCardItem }
  | { type: 'pair'; key: string; items: [HomeFeedCardItem] | [HomeFeedCardItem, HomeFeedCardItem] }
  /** The modules, always above the feed. */
  | { type: 'strip'; key: string; strip: HomeStripName; items: HomeFeedListing[] }
  | { type: 'operators'; key: 'operators'; items: HomeFeedListing[]; online: number }
  /** The feed's filters, between the modules and the feed. */
  | { type: 'filters'; key: 'filters' }
  | { type: 'end'; key: 'end' }
  /** P9: pages above here were let go to keep memory flat; reaching this row loads them back. */
  | { type: 'gap'; key: 'gap' }

export type HomeRowType = HomeRow['type']

export interface BuildHomeRowsOptions {
  /** More pages to come. While true, a last small card waits for its partner. */
  hasMore: boolean
  /** Keys of listings removed while the user scrolls ("إعلان اتشال"), e.g. CAR:123. */
  removedKeys?: ReadonlySet<string>
  /**
   * P9: the number of items (page one's) before the pages that were let go.
   * A gap row stands there, and small cards do not pair across it.
   */
  gapAt?: number | null
  /**
   * G3: the user's own new listing. It goes first, and the feed's own copy of it
   * (once the server has it) is left out, so it shows once.
   */
  own?: HomeFeedCardItem | null
}

/**
 * Turns the loaded items of every page, in order, into rows.
 *
 * - A large card is one row; two small cards in a row are one row.
 * - An operator is its own full-width row, whatever its layout (Dec 13:
 *   "سطر لوحدة بعرض الشاشة"). A small card waiting for its partner keeps
 *   waiting, so it pairs with the next small card after the operator and no hole shows.
 * - Small cards pair across page edges. While more pages are coming, a last
 *   small card with no partner waits, so a row never redraws from one card to
 *   two under the user's finger.
 * - A removed listing is left out and the small cards around it pair again,
 *   so no hole shows.
 * - The same key twice keeps only the first.
 * - The end row ("وصلت لآخر الإعلانات") comes only when the feed has no more
 *   and at least one card was shown.
 */
export function buildHomeRows(
  items: readonly HomeFeedCardItem[],
  { hasMore, removedKeys, gapAt = null, own = null }: BuildHomeRowsOptions,
): HomeRow[] {
  const rows: HomeRow[] = []
  const seen = new Set<string>()
  const ownKey = own && !removedKeys?.has(own.key) ? own.key : null
  let pendingSmall: HomeFeedCardItem | null = null
  let shownCards = 0

  if (own && ownKey) {
    seen.add(ownKey)
    rows.push({ type: 'own', key: `own:${ownKey}`, item: own })
    shownCards++
  }

  const flushPending = () => {
    if (pendingSmall) {
      rows.push({ type: 'pair', key: `pair:${pendingSmall.key}`, items: [pendingSmall] })
      pendingSmall = null
    }
  }

  for (let index = 0; index < items.length; index++) {
    if (index === gapAt) {
      flushPending()
      rows.push({ type: 'gap', key: 'gap' })
    }
    const item = items[index]
    if (seen.has(item.key) || removedKeys?.has(item.key)) continue
    seen.add(item.key)
    shownCards++

    if (item.entityType === 'OPERATOR') {
      rows.push({ type: 'operator', key: item.key, item })
    } else if (item.layout === 'large') {
      flushPending()
      rows.push({ type: 'large', key: item.key, item })
    } else if (pendingSmall) {
      rows.push({ type: 'pair', key: `pair:${pendingSmall.key}`, items: [pendingSmall, item] })
      pendingSmall = null
    } else {
      pendingSmall = item
    }
  }

  if (gapAt !== null && gapAt >= items.length) {
    flushPending()
    rows.push({ type: 'gap', key: 'gap' })
  }

  if (!hasMore) {
    flushPending()
    if (shownCards > 0) rows.push({ type: 'end', key: 'end' })
  }

  return rows
}

export interface BuildModuleRowsOptions {
  removedKeys?: ReadonlySet<string>
  /** The user's own new listing already stands above the modules. */
  ownKey?: string | null
}

/**
 * The modules as rows, in the drawing's order. An empty one is left out. A strip
 * draws listing photos, so an operator the server picked for one is left to the
 * operators' own row.
 */
export function buildModuleRows(modules: HomeFeedModules | null, { removedKeys, ownKey }: BuildModuleRowsOptions): HomeRow[] {
  if (!modules) return []
  const isShown = ({ key }: HomeFeedListing) => key !== ownKey && !removedKeys?.has(key)
  const strip = (name: HomeStripName): HomeRow[] => {
    const items = modules[name].filter((listing) => listing.entityType !== 'OPERATOR' && isShown(listing))
    return items.length > 0 ? [{ type: 'strip', key: `strip:${name}`, strip: name, items }] : []
  }
  const operators = modules.operators.filter(isShown)
  return [
    ...strip('quickPicks'),
    ...strip('nearbyServices'),
    ...(operators.length > 0
      ? [{ type: 'operators' as const, key: 'operators' as const, items: operators, online: modules.operatorsOnline }]
      : []),
  ]
}

const FILTERS_ROW: HomeRow = { type: 'filters', key: 'filters' }

/** The page's rows: the user's own new listing, the modules, the filters, then the feed. */
export function placeModuleRows(feedRows: readonly HomeRow[], moduleRows: readonly HomeRow[]): HomeRow[] {
  const feedStart = feedRows[0]?.type === 'own' ? 1 : 0
  return [...feedRows.slice(0, feedStart), ...moduleRows, FILTERS_ROW, ...feedRows.slice(feedStart)]
}

function sameList<T>(a: readonly T[], b: readonly T[]): boolean {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

/** The same row: same shape and the very same card objects (pages keep their objects). */
function sameRow(a: HomeRow, b: HomeRow): boolean {
  switch (a.type) {
    case 'large':
    case 'operator':
      return b.type === a.type && a.item === b.item
    case 'pair':
      return b.type === a.type && sameList<HomeFeedCardItem>(a.items, b.items)
    case 'strip':
      return b.type === a.type && sameList(a.items, b.items)
    case 'operators':
      return b.type === a.type && a.online === b.online && sameList(a.items, b.items)
    case 'own':
      // Built fresh from the store each time: the same listing and card is the same row.
      return b.type === 'own' && a.item.key === b.item.key && a.item.card === b.item.card
    case 'end':
    case 'gap':
      return b.type === a.type
    default:
      return false
  }
}

/**
 * Keeps each row object from the last build when nothing in it changed, so a new
 * page only draws its new rows: the list and the row components see the same
 * object and leave the rows already on screen as they are.
 */
export function reuseHomeRows(previous: readonly HomeRow[], next: HomeRow[]): HomeRow[] {
  if (previous.length === 0) return next
  const byKey = new Map<string, HomeRow>()
  for (const row of previous) byKey.set(row.key, row)
  let changed = previous.length !== next.length
  const rows = next.map((row, i) => {
    const old = byKey.get(row.key)
    const kept = old && sameRow(old, row) ? old : row
    if (kept !== previous[i]) changed = true
    return kept
  })
  return changed ? rows : (previous as HomeRow[])
}

export function getHomeRowType(row: HomeRow): HomeRowType {
  return row.type
}

export function getHomeRowKey(row: HomeRow): string {
  return row.key
}
