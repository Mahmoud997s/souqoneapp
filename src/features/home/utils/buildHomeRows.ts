import type { HomeFeedCardItem, HomeFeedListing, HomeFeedModules } from '../api/homeFeedTypes'
import type { HomeBrand } from './homeBrands'

/** The modules drawn as a row of listing photos. */
export type HomeStripName = 'quickPicks' | 'nearbyServices'

/**
 * Rows the home's list draws. getHomeRowType gives each shape a type of its own,
 * so the list can recycle a row only into a row of the same shape.
 */
export type HomeRow =
  /** The listing the user just published, over the parts of the page. */
  | { type: 'own'; key: 'own'; listing: HomeFeedListing }
  /** The parts of the page, always above the feed. */
  | { type: 'strip'; key: string; strip: HomeStripName; items: HomeFeedListing[] }
  | { type: 'brands'; key: 'brands'; brands: HomeBrand[] }
  | { type: 'operators'; key: 'operators'; items: HomeFeedListing[]; online: number }
  /** The feed's title and filters, between the parts and the feed. */
  | { type: 'filters'; key: 'filters' }
  | { type: 'large'; key: string; item: HomeFeedCardItem }
  | { type: 'operator'; key: string; item: HomeFeedCardItem }
  | { type: 'pair'; key: string; items: [HomeFeedCardItem, HomeFeedCardItem] }
  /** P9: pages above here were let go to keep memory flat; reaching this row loads them back. */
  | { type: 'gap'; key: 'gap' }

export type HomeRowType = Exclude<HomeRow['type'], 'strip'> | HomeStripName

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
}

/**
 * Turns the loaded items of every page, in order, into rows.
 *
 * - A large card is one row; two small cards in a row are one row.
 * - An operator is its own full-width row, whatever its layout. A small card waiting
 *   for its partner keeps waiting, so it pairs with the next small card after the operator.
 * - A small card with nobody beside it is drawn large, so no hole shows (his drawing).
 * - Small cards pair across page edges. While more pages are coming, a last small card
 *   waits, so a row never redraws from one card to two under the user's finger.
 * - A removed listing is left out and the small cards around it pair again.
 * - The same key twice keeps only the first.
 */
export function buildHomeRows(
  items: readonly HomeFeedCardItem[],
  { hasMore, removedKeys, gapAt = null }: BuildHomeRowsOptions,
): HomeRow[] {
  const rows: HomeRow[] = []
  const seen = new Set<string>()
  let waiting: HomeFeedCardItem | null = null

  const drawLarge = (item: HomeFeedCardItem) => rows.push({ type: 'large', key: item.key, item })
  const stopWaiting = () => {
    if (waiting) drawLarge(waiting)
    waiting = null
  }
  const openGap = () => {
    stopWaiting()
    rows.push({ type: 'gap', key: 'gap' })
  }

  items.forEach((item, index) => {
    if (index === gapAt) openGap()
    if (seen.has(item.key) || removedKeys?.has(item.key)) return
    seen.add(item.key)

    if (item.entityType === 'OPERATOR') {
      rows.push({ type: 'operator', key: item.key, item })
    } else if (item.layout === 'large') {
      stopWaiting()
      drawLarge(item)
    } else if (waiting) {
      rows.push({ type: 'pair', key: `pair:${waiting.key}`, items: [waiting, item] })
      waiting = null
    } else {
      waiting = item
    }
  })

  if (gapAt !== null && gapAt >= items.length) openGap()
  if (!hasMore) stopWaiting()
  return rows
}

/**
 * The parts of the page as rows, in the drawing's order. An empty one is left out. A strip
 * draws listing photos, so an operator the server picked for one is left to the
 * operators' own row.
 */
export function buildModuleRows(
  modules: HomeFeedModules | null,
  brands: HomeBrand[],
  removedKeys?: ReadonlySet<string>,
): HomeRow[] {
  const isShown = ({ key }: HomeFeedListing) => !removedKeys?.has(key)
  const strip = (name: HomeStripName): HomeRow[] => {
    const items = modules?.[name].filter((listing) => listing.entityType !== 'OPERATOR' && isShown(listing)) ?? []
    return items.length > 0 ? [{ type: 'strip', key: `strip:${name}`, strip: name, items }] : []
  }
  const operators = modules?.operators.filter(isShown) ?? []
  return [
    ...strip('quickPicks'),
    ...strip('nearbyServices'),
    ...(brands.length > 0 ? [{ type: 'brands' as const, key: 'brands' as const, brands }] : []),
    ...(operators.length > 0
      ? [{ type: 'operators' as const, key: 'operators' as const, items: operators, online: modules?.operatorsOnline ?? 0 }]
      : []),
  ]
}

export const FILTERS_ROW: HomeRow = { type: 'filters', key: 'filters' }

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
    case 'brands':
      return b.type === a.type && a.brands === b.brands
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

/** The two strips never take each other's place: one would come sideways where the other was left. */
export function getHomeRowType(row: HomeRow): HomeRowType {
  return row.type === 'strip' ? row.strip : row.type
}

export function getHomeRowKey(row: HomeRow): string {
  return row.key
}
