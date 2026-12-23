import type { HomeFeedListing } from '../api/homeFeedTypes'
import { buildHomeRows, buildModuleRows, getHomeRowType, reuseHomeRows, type HomeRow } from '../utils/buildHomeRows'
import { brand, card, listing, modules } from './fixtures'
import { feedPositions } from '../events/homeImpressions'

const ids = (items: readonly HomeFeedListing[]) => items.map((item) => item.id).join(',')

function shapeOf(row: HomeRow): string {
  switch (row.type) {
    case 'pair':
    case 'operators':
      return `${row.type}(${ids(row.items)})`
    case 'strip':
      return `${row.strip}(${ids(row.items)})`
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
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['large(1)', 'pair(2,3)', 'pair(4,5)'])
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

  it('draws the small card left alone at the end of the feed large, so no hole shows beside it', () => {
    const rows = buildHomeRows([card('1', 'small'), card('2', 'small'), card('3', 'small')], { hasMore: false })
    expect(shape(rows)).toEqual(['pair(1,2)', 'large(3)'])
  })

  it('gives an operator its own full-width row whatever its layout', () => {
    const items = [card('1', 'large'), card('o1', 'small', 'OPERATOR'), card('o2', 'large', 'OPERATOR'), card('2', 'small'), card('3', 'small')]
    const rows = buildHomeRows(items, { hasMore: false })
    expect(shape(rows)).toEqual(['large(1)', 'operator(o1)', 'operator(o2)', 'pair(2,3)'])
    expect(rows.map(getHomeRowType)).toContain('operator')
    expect(rows[1].key).toBe('OPERATOR:o1')
  })

  it('lets a waiting small card pair with the next small card after an operator, so no hole shows', () => {
    const items = [card('1', 'small'), card('o1', 'small', 'OPERATOR'), card('2', 'small')]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['operator(o1)', 'pair(1,2)'])
    // While more pages come, the waiting card stays hidden and the operator row shows.
    expect(shape(buildHomeRows(items.slice(0, 2), { hasMore: true }))).toEqual(['operator(o1)'])
  })

  it('leaves out removed listings and pairs the small cards around them again', () => {
    const items = [card('1', 'small'), card('2', 'small'), card('3', 'small'), card('4', 'large')]
    const rows = buildHomeRows(items, { hasMore: false, removedKeys: new Set(['CAR:2']) })
    expect(shape(rows)).toEqual(['pair(1,3)', 'large(4)'])
  })

  it('keeps the first of two items with the same key', () => {
    const items = [card('1', 'large'), card('1', 'large'), card('2', 'large')]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['large(1)', 'large(2)'])
  })

  it('has no rows on an empty tab', () => {
    expect(buildHomeRows([], { hasMore: false })).toEqual([])
  })

  it('names each row type for FlashList recycling', () => {
    const rows = buildHomeRows([card('1', 'large'), card('2', 'small'), card('3', 'small')], { hasMore: false })
    expect(rows.map(getHomeRowType)).toEqual(['large', 'pair'])
  })

})

describe('the parts above the feed', () => {
  const brands = [brand('toyota')]
  const all = modules({
    nearbyServices: [listing('s1', 'SERVICE'), listing('s2', 'SERVICE')],
    quickPicks: [listing('1'), listing('b1', 'BUS')],
    operators: [listing('o1', 'OPERATOR'), listing('o2', 'OPERATOR')],
    operatorsOnline: 1,
  })

  it('come in the order of the drawing: quick picks, nearby services, brands, operators', () => {
    expect(shape(buildModuleRows(all, brands))).toEqual(['quickPicks(1,b1)', 'nearbyServices(s1,s2)', 'brands', 'operators(o1,o2)'])
  })

  it('stand in the list as four kinds of row, so none takes the place of another', () => {
    expect(new Set(buildModuleRows(all, brands).map(getHomeRowType)).size).toBe(4)
  })

  it('are left out when empty, and the brands stay when the server could not read the others', () => {
    expect(shape(buildModuleRows({ ...all, nearbyServices: [] }, []))).toEqual(['quickPicks(1,b1)', 'operators(o1,o2)'])
    expect(shape(buildModuleRows(null, brands))).toEqual(['brands'])
  })

  it('leave out a removed listing, and an operator among the photo cards', () => {
    const picked = { ...all, quickPicks: [...all.quickPicks, listing('o9', 'OPERATOR')] }
    const rows = buildModuleRows(picked, [], new Set(['SERVICE:s1', 'OPERATOR:o2']))
    expect(shape(rows)).toEqual(['quickPicks(1,b1)', 'nearbyServices(s2)', 'operators(o1)'])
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
    expect(shape(removed)).toEqual(['large(1)', 'large(3)', 'large(5)', 'pair(6,7)'])
    expect(rows).toContain(removed[0])
    expect(rows).not.toContain(removed[1])
    expect(rows).toContain(removed[3])
  })

  it('gives a new row only to the part that changed', () => {
    const before = modules({ quickPicks: [listing('1'), listing('2')], operators: [listing('o1', 'OPERATOR')], operatorsOnline: 1 })
    const brands = [brand('toyota')]
    const first = reuseHomeRows([], buildModuleRows(before, brands))
    const isKept = (rows: readonly HomeRow[]) => rows.map((row, i) => row === first[i])

    expect(isKept(reuseHomeRows(first, buildModuleRows(before, brands, new Set(['CAR:1']))))).toEqual([false, true, true])
    expect(isKept(reuseHomeRows(first, buildModuleRows({ ...before, operatorsOnline: 2 }, brands)))).toEqual([true, true, false])
    expect(isKept(reuseHomeRows(first, buildModuleRows(before, [brand('kia')])))).toEqual([true, false, true])
  })

  it('P9: puts the gap row where pages were let go, and never pairs small cards across it', () => {
    const items = [card('1', 'small'), card('o1', 'small', 'OPERATOR'), card('2', 'small'), card('3', 'small')]
    expect(shape(buildHomeRows(items, { hasMore: true, gapAt: 2 }))).toEqual(['operator(o1)', 'large(1)', 'gap', 'pair(2,3)'])
    expect(shape(buildHomeRows(items.slice(0, 2), { hasMore: true, gapAt: 2 }))).toEqual(['operator(o1)', 'large(1)', 'gap'])
    expect(shape(buildHomeRows(items, { hasMore: true, gapAt: null }))).not.toContain('gap')
  })

  it('P9: a card keeps its feed position after the pages above it were let go', () => {
    const rows = buildHomeRows([card('1', 'large'), card('2', 'large'), card('9', 'large')], { hasMore: true, gapAt: 2 })
    const positions = feedPositions(rows, 14)
    expect(positions.get('CAR:1')).toBe(0)
    expect(positions.get('CAR:2')).toBe(1)
    expect(positions.get('CAR:9')).toBe(16)
  })
})
