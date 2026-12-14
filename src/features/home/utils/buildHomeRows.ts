import {
  HOME_FEED_ENTITY_TYPES,
  type HomeFeedCardItem,
  type HomeFeedItem,
  type HomeFeedStripItem,
} from '../api/homeFeedTypes'

/**
 * Rows the home list draws (plan 6.1). One FlashList row type each, so
 * getItemType can recycle a row only into a row of the same shape.
 */
export type HomeRow =
  | { type: 'large'; key: string; item: HomeFeedCardItem }
  /** G3: the listing the user just published, on top of their own home. */
  | { type: 'own'; key: string; item: HomeFeedCardItem }
  | { type: 'operator'; key: string; item: HomeFeedCardItem }
  | { type: 'operators'; key: string; items: HomeFeedCardItem[] }
  | { type: 'pair'; key: string; items: [HomeFeedCardItem] | [HomeFeedCardItem, HomeFeedCardItem] }
  | { type: 'strip'; key: string; strip: HomeFeedStripItem['strip'] }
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
   * Gather the operators into one "مشغلين معدات" slider (approved preview, Dec 13),
   * placed where the first one comes. The mixed home ("الكل") does this; the operators
   * section keeps one full-width row per operator.
   */
  groupOperators?: boolean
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

const KNOWN_ENTITY_TYPES: ReadonlySet<string> = new Set(HOME_FEED_ENTITY_TYPES)

function isKnownCard(item: HomeFeedItem): item is HomeFeedCardItem {
  return item.kind === 'card' && KNOWN_ENTITY_TYPES.has(item.entityType) && (item.layout === 'large' || item.layout === 'small')
}

/**
 * Turns the loaded items of every page, in order, into rows.
 *
 * - A large card is one row; two small cards in a row are one row.
 * - An operator is its own full-width row, whatever its layout (Dec 13:
 *   "سطر لوحدة بعرض الشاشة"). With groupOperators, every operator goes into one
 *   "مشغلين معدات" slider row instead, at the place of the first one; operators of
 *   later pages join it. Either way a small card waiting for its partner keeps
 *   waiting, so it pairs with the next small card after the operator and no hole shows.
 * - Small cards pair across page edges. While more pages are coming, a last
 *   small card with no partner waits, so a row never redraws from one card to
 *   two under the user's finger.
 * - A removed listing is left out and the small cards around it pair again,
 *   so no hole shows.
 * - The same key twice keeps only the first; unknown card kinds from a newer
 *   server are skipped; a strip whose cards were all removed is skipped.
 * - A strip's cards are photo micro cards, so an operator in a strip is left out;
 *   operators have their own "مشغلين معدات" slider.
 * - The end row ("وصلت لآخر الإعلانات") comes only when the feed has no more
 *   and at least one card was shown.
 */
export function buildHomeRows(
  items: readonly HomeFeedItem[],
  { hasMore, removedKeys, groupOperators = false, gapAt = null, own = null }: BuildHomeRowsOptions,
): HomeRow[] {
  const rows: HomeRow[] = []
  const seen = new Set<string>()
  const ownKey = own && !removedKeys?.has(own.key) ? own.key : null
  let pendingSmall: HomeFeedCardItem | null = null
  let operatorsRow: Extract<HomeRow, { type: 'operators' }> | null = null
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
    if (!item || seen.has(item.key)) continue
    seen.add(item.key)

    if (item.kind === 'strip') {
      const entries = (item.strip?.items ?? []).filter(
        (e) =>
          KNOWN_ENTITY_TYPES.has(e.entityType) &&
          e.entityType !== 'OPERATOR' &&
          `${e.entityType}:${e.id}` !== ownKey &&
          !removedKeys?.has(`${e.entityType}:${e.id}`),
      )
      if (entries.length === 0) continue
      flushPending()
      rows.push({ type: 'strip', key: item.key, strip: { ...item.strip, items: entries } })
      continue
    }

    if (!isKnownCard(item) || removedKeys?.has(item.key)) continue
    shownCards++

    if (item.entityType === 'OPERATOR' && groupOperators) {
      if (operatorsRow) {
        operatorsRow.items.push(item)
      } else {
        operatorsRow = { type: 'operators', key: `operators:${item.key}`, items: [item] }
        rows.push(operatorsRow)
      }
    } else if (item.entityType === 'OPERATOR') {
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
    case 'operators':
    case 'pair':
      return b.type === a.type && sameList<HomeFeedCardItem>(a.items, b.items)
    case 'own':
      // Built fresh from the store each time: the same listing and card is the same row.
      return b.type === 'own' && a.item.key === b.item.key && a.item.card === b.item.card
    case 'strip': {
      if (b.type !== 'strip') return false
      const { items: ai, ...aRest } = a.strip
      const { items: bi, ...bRest } = b.strip
      const aKeys = Object.keys(aRest) as (keyof typeof aRest)[]
      if (aKeys.length !== Object.keys(bRest).length) return false
      return aKeys.every((k) => aRest[k] === bRest[k]) && sameList(ai, bi)
    }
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
 * object and leave the rows already on screen as they are. A row that changed
 * (the operators slider gaining operators of the new page) is the new object.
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
