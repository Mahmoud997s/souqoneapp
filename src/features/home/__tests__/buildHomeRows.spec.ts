import { buildHomeRows, getHomeRowType, reuseHomeRows } from '../utils/buildHomeRows'
import { card, strip } from './fixtures'
import { feedPositions } from '../events/homeImpressions'
import { nearGap, LOAD_PREVIOUS_SCREENS } from '../components/HomeFeedList'

const shape = (rows: ReturnType<typeof buildHomeRows>) =>
  rows.map((r) =>
    r.type === 'pair' ? `pair(${r.items.map((i) => i.id).join(',')})` : r.type === 'large' ? `large(${r.item.id})` : r.type === 'operator' ? `operator(${r.item.id})` : r.type === 'strip' ? `strip(${r.strip.items.length})` : r.type === 'operators' ? `operators(${r.items.map((i) => i.id).join(',')})` : r.type,
  )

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

  it('never puts a strip inside a pair', () => {
    const items = [card('1', 'small'), strip('strip:1', ['a', 'b']), card('2', 'small')]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['pair(1)', 'strip(2)', 'pair(2)', 'end'])
  })

  it('leaves out removed listings and pairs the small cards around them again', () => {
    const items = [card('1', 'small'), card('2', 'small'), card('3', 'small'), card('4', 'large')]
    const rows = buildHomeRows(items, { hasMore: false, removedKeys: new Set(['CAR:2']) })
    expect(shape(rows)).toEqual(['pair(1,3)', 'large(4)', 'end'])
  })

  it('drops removed cards from a strip, and a strip left empty', () => {
    const items = [strip('strip:1', ['a', 'b']), strip('strip:2', ['c']), card('1', 'large')]
    const rows = buildHomeRows(items, { hasMore: false, removedKeys: new Set(['SERVICE:a', 'SERVICE:c']) })
    expect(shape(rows)).toEqual(['strip(1)', 'large(1)', 'end'])
  })

  it('keeps the first of two items with the same key', () => {
    const items = [card('1', 'large'), card('1', 'large'), card('2', 'large')]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['large(1)', 'large(2)', 'end'])
  })

  it('skips card kinds a newer server may add', () => {
    const odd = { ...card('9', 'large'), entityType: 'JOB' } as any
    const items = [odd, card('1', 'large'), { key: 'x', kind: 'banner' } as any]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['large(1)', 'end'])
  })

  it('has no end row on an empty tab, and none while more pages come', () => {
    expect(buildHomeRows([], { hasMore: false })).toEqual([])
    expect(shape(buildHomeRows([card('1', 'large')], { hasMore: true }))).toEqual(['large(1)'])
  })

  it('names each row type for FlashList recycling', () => {
    const rows = buildHomeRows([card('1', 'large'), card('2', 'small'), card('3', 'small'), strip('s', ['a'])], { hasMore: false })
    expect(rows.map(getHomeRowType)).toEqual(['large', 'pair', 'strip', 'end'])
  })

  it('on the mixed home, puts every operator in one slider row where the first one was, across pages', () => {
    const items = [card('1', 'large'), card('o1', 'small', 'OPERATOR'), card('2', 'small'), card('3', 'small'), card('o2', 'large', 'OPERATOR')]
    const rows = buildHomeRows(items, { hasMore: false, groupOperators: true })
    expect(shape(rows)).toEqual(['large(1)', 'operators(o1,o2)', 'pair(2,3)', 'end'])
    expect(rows[1].key).toBe('operators:OPERATOR:o1')
    expect(getHomeRowType(rows[1])).toBe('operators')
  })

  it('keeps operator rows as they are when operators are not grouped (the operators section)', () => {
    const items = [card('o1', 'small', 'OPERATOR'), card('o2', 'small', 'OPERATOR')]
    expect(shape(buildHomeRows(items, { hasMore: false }))).toEqual(['operator(o1)', 'operator(o2)', 'end'])
  })

  it('leaves operators out of a strip, since they have their own slider', () => {
    const s1 = strip('strip:1', ['a', 'b'])
    s1.strip.items.push({ entityType: 'OPERATOR', id: 'o9', card: { id: 'o9' } })
    expect(shape(buildHomeRows([s1, card('1', 'large')], { hasMore: false }))).toEqual(['strip(2)', 'large(1)', 'end'])
  })
})

describe('reuseHomeRows', () => {
  const page1 = [card('1', 'large'), card('2', 'small'), card('3', 'small'), strip('s1', ['4'])]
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

  it('gives a new row when its cards changed: the operators slider grows, a removed card re-pairs', () => {
    const op = (id: string) => card(id, 'small', 'OPERATOR')
    const a = [op('o1'), card('1', 'large')]
    const first = reuseHomeRows([], buildHomeRows(a, { hasMore: true, groupOperators: true }))
    const second = reuseHomeRows(first, buildHomeRows([...a, op('o2')], { hasMore: true, groupOperators: true }))
    expect(second[0]).not.toBe(first[0])
    expect(second[0].type === 'operators' && second[0].items).toHaveLength(2)
    expect(second[1]).toBe(first[1])

    const rows = reuseHomeRows([], buildHomeRows([...page1, ...page2], { hasMore: true }))
    const removed = reuseHomeRows(rows, buildHomeRows([...page1, ...page2], { hasMore: true, removedKeys: new Set([page1[1].key]) }))
    const pair = removed.find((r) => r.type === 'pair')
    expect(rows).not.toContain(pair)
  })

  it('P9: puts the gap row where pages were let go, never pairs small cards across it, and keeps one operators slider', () => {
    const items = [card('1', 'small'), card('o1', 'small', 'OPERATOR'), card('2', 'small'), card('3', 'small'), card('o2', 'large', 'OPERATOR')]
    expect(shape(buildHomeRows(items, { hasMore: true, gapAt: 2, groupOperators: true }))).toEqual([
      'operators(o1,o2)',
      'pair(1)',
      'gap',
      'pair(2,3)',
    ])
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
