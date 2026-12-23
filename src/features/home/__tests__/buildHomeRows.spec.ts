import type { HomeFeedListing } from '../api/homeFeedTypes'
import { buildHomeRows, buildModuleRows, getHomeRowType, placeModuleRows, reuseHomeRows, type HomeRow } from '../utils/buildHomeRows'
import { card, listing, modules } from './fixtures'
import { feedPositions } from '../events/homeImpressions'
import { nearGap, LOAD_PREVIOUS_SCREENS } from '../components/HomeFeedList'

const ids = (items: readonly HomeFeedListing[]) => items.map((item) => item.id).join(',')

function shapeOf(row: HomeRow): string {
  switch (row.type) {
    case 'pair':
    case 'operators':
      return `${row.type}(${ids(row.items)})`
    case 'strip':
      return `${row.strip}(${ids(row.items)})`
    case 'own':
    case 'large':
    case 'operator':
      return `${row.type}(${row.item.id})`
    default:
      return row.type
  }
}

const shape = (rows: readonly HomeRow[]) => rows.map(shapeOf)

describe('buildHomeRows', () => {
  it('makes one row per large card and one per two small cards', () => {
    const items = [card('1', 'large'), card('2', 'small'), card('3', 'small'), card('4', 'small'), card('5', 'small')]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['large(1)', 'pair(2,3)', 'pair(4,5)', 'end'])
  })

  it('holds a last small card while more pages come, then pairs it across the page edge', () => {
    const page1 = [card('1', 'large'), card('2', 'small'), card('3', 'small'), card('4', 'small')]
    expect(shape(buildHomeRows(page1, { hasMore: true }))).toEqual(['large(1)', 'pair(2,3)'])

    const both = [...page1, card('5', 'small'), card('6', 'large')]
    const rows = buildHomeRows(both, { hasMore: true })
    expect(shape(rows)).toEqual(['large(1)', 'pair(2,3)', 'pair(4,5)', 'large(6)'])
    // The row keeps the key it gets from its first card, so it is stable once shown.
    expect(rows[2].key).toBe('pair:CAR:4')
  })

  it('shows a lone small card at the very end of the feed, then the end row', () => {
    const rows = buildHomeRows([card('1', 'small'), card('2', 'small'), card('3', 'small')], { hasMore: false })
    expect(shape(rows)).toEqual(['pair(1,2)', 'pair(3)', 'end'])
  })

  it('gives an operator its own full-width row whatever its layout', () => {
    const items = [card('1', 'large'), card('o1', 'small', 'OPERATOR'), card('o2', 'large', 'OPERATOR'), card('2', 'small'), card('3', 'small')]
    const rows = buildHomeRows(items, { hasMore: false })
    expect(shape(rows)).toEqual(['large(1)', 'operator(o1)', 'operator(o2)', 'pair(2,3)', 'end'])
    expect(rows.map(getHomeRowType)).toContain('operator')
    expect(rows[1].key).toBe('OPERATOR:o1')
  })

  it('lets a waiting small card pair with the next small card after an operator, so no hole shows', () => {
    const items = [card('1', 'small'), card('o1', 'small', 'OPERATOR'), card('2', 'small')]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['operator(o1)', 'pair(1,2)', 'end'])
    // While more pages come, the waiting card stays hidden and the operator row shows.
    expect(shape(buildHomeRows(items.slice(0, 2), { hasMore: true }))).toEqual(['operator(o1)'])
  })

  it('leaves out removed listings and pairs the small cards around them again', () => {
    const items = [card('1', 'small'), card('2', 'small'), card('3', 'small'), card('4', 'large')]
    const rows = buildHomeRows(items, { hasMore: false, removedKeys: new Set(['CAR:2']) })
    expect(shape(rows)).toEqual(['pair(1,3)', 'large(4)', 'end'])
  })

  it('keeps the first of two items with the same key', () => {
    const items = [card('1', 'large'), card('1', 'large'), card('2', 'large')]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['large(1)', 'large(2)', 'end'])
  })

  it('has no end row on an empty tab, and none while more pages come', () => {
    expect(buildHomeRows([], { hasMore: false })).toEqual([])
    expect(shape(buildHomeRows([card('1', 'large')], { hasMore: true }))).toEqual(['large(1)'])
  })

  it('names each row type for FlashList recycling', () => {
    const rows = buildHomeRows([card('1', 'large'), card('2', 'small'), card('3', 'small')], { hasMore: false })
    expect(rows.map(getHomeRowType)).toEqual(['large', 'pair', 'end'])
  })

})

describe('the modules above the feed', () => {
  const all = modules({
    nearbyServices: [listing('s1', 'SERVICE'), listing('s2', 'SERVICE')],
    quickPicks: [listing('1'), listing('b1', 'BUS')],
    operators: [listing('o1', 'OPERATOR'), listing('o2', 'OPERATOR')],
    operatorsOnline: 1,
  })

  it('come in the order of the drawing: quick picks, nearby services, operators', () => {
    expect(shape(buildModuleRows(all, {}))).toEqual(['quickPicks(1,b1)', 'nearbyServices(s1,s2)', 'operators(o1,o2)'])
  })

  it('are left out when empty, and altogether when the server could not read them', () => {
    expect(shape(buildModuleRows({ ...all, nearbyServices: [] }, {}))).toEqual(['quickPicks(1,b1)', 'operators(o1,o2)'])
    expect(buildModuleRows(null, {})).toEqual([])
  })

  it('leave out a removed listing, the one already on top as the user\'s own, and an operator among the photo cards', () => {
    const picked = { ...all, quickPicks: [...all.quickPicks, listing('o9', 'OPERATOR')] }
    const rows = buildModuleRows(picked, { removedKeys: new Set(['SERVICE:s1', 'OPERATOR:o2']), ownKey: 'CAR:1' })
    expect(shape(rows)).toEqual(['quickPicks(b1)', 'nearbyServices(s2)', 'operators(o1)'])
  })

  it('stand under the user\'s own new listing and above the feed', () => {
    const feed = buildHomeRows([card('5', 'large')], { hasMore: true, own: card('9', 'large') })
    const moduleRows = buildModuleRows({ ...all, nearbyServices: [], operators: [] }, {})
    expect(shape(placeModuleRows(feed, moduleRows))).toEqual(['own(9)', 'quickPicks(1,b1)', 'large(5)'])
    expect(shape(placeModuleRows(feed.slice(1), moduleRows))).toEqual(['quickPicks(1,b1)', 'large(5)'])
  })
})

describe('reuseHomeRows', () => {
  const page1 = [card('1', 'large'), card('2', 'small'), card('3', 'small')]
  const page2 = [card('5', 'large'), card('6', 'small'), card('7', 'small')]

  it('keeps every row of the earlier pages as the same object when a page comes', () => {
    const first = reuseHomeRows([], buildHomeRows(page1, { hasMore: true }))
    const second = reuseHomeRows(first, buildHomeRows([...page1, ...page2], { hasMore: true }))
    expect(second).toHaveLength(first.length + 2)
    first.forEach((row, i) => expect(second[i]).toBe(row))
  })

  it('gives the same array back when nothing changed', () => {
    const first = reuseHomeRows([], buildHomeRows(page1, { hasMore: true }))
    expect(reuseHomeRows(first, buildHomeRows(page1, { hasMore: true }))).toBe(first)
  })

  it('gives a new row to a pair that a removed listing re-pairs, and leaves the others', () => {
    const rows = reuseHomeRows([], buildHomeRows([...page1, ...page2], { hasMore: true }))
    const removed = reuseHomeRows(rows, buildHomeRows([...page1, ...page2], { hasMore: true, removedKeys: new Set(['CAR:2']) }))
    expect(shape(removed)).toEqual(['large(1)', 'pair(3)', 'large(5)', 'pair(6,7)'])
    expect(rows).toContain(removed[0])
    expect(rows).not.toContain(removed[1])
    expect(rows).toContain(removed[3])
  })

  it('gives a new row only to the module that changed', () => {
    const before = modules({ quickPicks: [listing('1'), listing('2')], operators: [listing('o1', 'OPERATOR')], operatorsOnline: 1 })
    const first = reuseHomeRows([], buildModuleRows(before, {}))
    const removed = reuseHomeRows(first, buildModuleRows(before, { removedKeys: new Set(['CAR:1']) }))
    expect(removed[0]).not.toBe(first[0])
    expect(removed[1]).toBe(first[1])

    const online = reuseHomeRows(first, buildModuleRows({ ...before, operatorsOnline: 2 }, {}))
    expect(online[0]).toBe(first[0])
    expect(online[1]).toMatchObject({ type: 'operators', online: 2 })
  })

  it('P9: puts the gap row where pages were let go, and never pairs small cards across it', () => {
    const items = [card('1', 'small'), card('o1', 'small', 'OPERATOR'), card('2', 'small'), card('3', 'small')]
    expect(shape(buildHomeRows(items, { hasMore: true, gapAt: 2 }))).toEqual(['operator(o1)', 'pair(1)', 'gap', 'pair(2,3)'])
    expect(shape(buildHomeRows(items.slice(0, 2), { hasMore: true, gapAt: 2 }))).toEqual(['operator(o1)', 'pair(1)', 'gap'])
    expect(shape(buildHomeRows(items, { hasMore: true, gapAt: null }))).not.toContain('gap')
  })

  it('P9: a card keeps its feed position after the pages above it were let go', () => {
    const rows = buildHomeRows([card('1', 'large'), card('2', 'large'), card('9', 'large')], { hasMore: true, gapAt: 2 })
    const positions = feedPositions(rows, 14)
    expect(positions.get('CAR:1')).toBe(0)
    expect(positions.get('CAR:2')).toBe(1)
    expect(positions.get('CAR:9')).toBe(16)
  })

  it('P9: asks for the pages let go only within two screens of the gap', () => {
    expect(nearGap(5000, 800, -1)).toBe(false)
    expect(nearGap(3000 + 800 * LOAD_PREVIOUS_SCREENS, 800, 3000)).toBe(true)
    expect(nearGap(3001 + 800 * LOAD_PREVIOUS_SCREENS, 800, 3000)).toBe(false)
  })
})
