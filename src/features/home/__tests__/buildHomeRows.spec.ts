import type { HomeFeedListing } from '../api/homeFeedTypes'
import { buildHomeRows, buildModuleRows, getHomeRowKey, getHomeRowType, reuseHomeRows, type HomeRow } from '../utils/buildHomeRows'
import { brand, card, listing, modules } from './fixtures'
import { feedPositions } from '../events/homeImpressions'

const ids = (items: readonly HomeFeedListing[]) => items.map((item) => item.id).join(',')

function shapeOf(row: HomeRow): string {
  switch (row.type) {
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
  it('gives every ad a large card of its own, and an operator a row of another shape', () => {
    const rows = buildHomeRows([card('1'), card('2'), card('o1', 'OPERATOR'), card('3')])
    expect(shape(rows)).toEqual(['large(1)', 'large(2)', 'operator(o1)', 'large(3)'])
    expect(rows.map(getHomeRowType)).toEqual(['large', 'large', 'operator', 'large'])
    expect(rows.map(getHomeRowKey)).toEqual(['CAR:1', 'CAR:2', 'OPERATOR:o1', 'CAR:3'])
  })

  it('leaves out removed listings', () => {
    const rows = buildHomeRows([card('1'), card('2'), card('3')], { removedKeys: new Set(['CAR:2']) })
    expect(shape(rows)).toEqual(['large(1)', 'large(3)'])
  })

  it('keeps the first of two items with the same key', () => {
    const items = [card('1'), card('1'), card('2')]
    expect(shape(buildHomeRows(items))).toEqual(['large(1)', 'large(2)'])
  })

  it('has no rows on an empty tab', () => {
    expect(buildHomeRows([])).toEqual([])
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
  const page1 = [card('1'), card('2'), card('3')]
  const page2 = [card('5'), card('6'), card('7')]

  it('keeps every row of the earlier pages as the same object when a page comes', () => {
    const first = reuseHomeRows([], buildHomeRows(page1))
    const second = reuseHomeRows(first, buildHomeRows([...page1, ...page2]))
    expect(second).toHaveLength(first.length + 3)
    first.forEach((row, i) => expect(second[i]).toBe(row))
  })

  it('gives the same array back when nothing changed', () => {
    const first = reuseHomeRows([], buildHomeRows(page1))
    expect(reuseHomeRows(first, buildHomeRows(page1))).toBe(first)
  })

  it('keeps every other row when a listing is removed', () => {
    const rows = reuseHomeRows([], buildHomeRows([...page1, ...page2]))
    const left = reuseHomeRows(rows, buildHomeRows([...page1, ...page2], { removedKeys: new Set(['CAR:2']) }))
    expect(left).toHaveLength(rows.length - 1)
    left.forEach((row) => expect(rows).toContain(row))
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

  it('P9: puts the gap row where pages were let go', () => {
    const items = [card('1'), card('2'), card('3')]
    expect(shape(buildHomeRows(items, { gapAt: 2 }))).toEqual(['large(1)', 'large(2)', 'gap', 'large(3)'])
    expect(shape(buildHomeRows(items.slice(0, 2), { gapAt: 2 }))).toEqual(['large(1)', 'large(2)', 'gap'])
    expect(shape(buildHomeRows(items, { gapAt: null }))).not.toContain('gap')
  })

  it('P9: a card keeps its feed position after the pages above it were let go', () => {
    const rows = buildHomeRows([card('1'), card('2'), card('9')], { gapAt: 2 })
    const positions = feedPositions(rows, 14)
    expect(positions.get('CAR:1')).toBe(0)
    expect(positions.get('CAR:2')).toBe(1)
    expect(positions.get('CAR:9')).toBe(16)
  })
})
