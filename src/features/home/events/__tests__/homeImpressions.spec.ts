import { card, listing } from '../../__tests__/fixtures'
import type { HomeRow } from '../../utils/buildHomeRows'
import { createHomeImpressionTracker, feedPositions, type ImpressionEntry } from '../homeImpressions'
import { eventSection, filterApplyEvent, searchEvent } from '../searchEvents'

const a = card('a')
const b = card('b')
const c = card('c')
const op = card('o1', 'OPERATOR')

const rows: HomeRow[] = [
  { type: 'strip', key: 'strip:nearbyServices', strip: 'nearbyServices', items: [listing('x', 'SERVICE'), listing('y', 'SERVICE')] },
  { type: 'operators', key: 'operators', items: [listing('o9', 'OPERATOR')], online: 1 },
  { type: 'large', key: 'r1', item: a },
  { type: 'large', key: 'r2', item: b },
  { type: 'large', key: 'r3', item: c },
  { type: 'operator', key: 'r4', item: op },
]

const [strip, operators, large, second, third] = rows
const stripEntry = (id: string, position: number): ImpressionEntry => ({ entityType: 'SERVICE', id, position, source: 'home_strip' })

describe('feed positions', () => {
  it('counts the cards of the feed in the order they come, and leaves the modules above it to their own count', () => {
    expect([...feedPositions(rows)]).toEqual([[a.key, 0], [b.key, 1], [c.key, 2], [op.key, 3]])
  })

  it('keeps a card in its place when the pages before it were let go', () => {
    expect([...feedPositions([large, { type: 'gap', key: 'gap' }, second, third], 40)]).toEqual([[a.key, 0], [b.key, 41], [c.key, 42]])
  })
})

describe('home impressions (plan 6.4)', () => {
  it('counts each card once per session, with its place and the session', () => {
    const track = jest.fn()
    const t = createHomeImpressionTracker(track)
    t.setSession('sess-1')
    const p = feedPositions(rows)
    t.setVisibleRows([large, second, third], p)
    t.setVisibleRows([large, second, third], p)
    expect(track).toHaveBeenCalledTimes(3)
    expect(track.mock.calls[2][0]).toEqual({
      type: 'impression',
      entityType: 'CAR',
      entityId: 'c',
      source: 'home',
      sessionId: 'sess-1',
      position: 2,
    })

    t.setSession('sess-2')
    t.setVisibleRows([large], p)
    expect(track).toHaveBeenCalledTimes(4)
  })

  it('counts nothing before the feed has a session', () => {
    const track = jest.fn()
    const t = createHomeImpressionTracker(track)
    t.setVisibleRows(rows, feedPositions(rows))
    expect(track).not.toHaveBeenCalled()
  })

  it.each([strip, operators])('counts a card of the $key slider only while its row is on screen', (row) => {
    const track = jest.fn()
    const t = createHomeImpressionTracker(track)
    t.setSession('s')
    t.setSliderCards(row.key, [stripEntry('x', 0)])
    expect(track).not.toHaveBeenCalled()

    t.setVisibleRows([row], new Map())
    expect(track).toHaveBeenCalledWith(expect.objectContaining({ entityId: 'x', source: 'home_strip', position: 0 }))

    t.setSliderCards(row.key, [stripEntry('x', 0), stripEntry('y', 1)])
    expect(track).toHaveBeenCalledTimes(2)

    t.setVisibleRows([], new Map())
    t.setSliderCards(row.key, [stripEntry('z', 2)])
    expect(track).toHaveBeenCalledTimes(2)
  })

  it('keeps the place within what the server takes', () => {
    const track = jest.fn()
    const t = createHomeImpressionTracker(track)
    t.setSession('s')
    t.setVisibleRows([large], new Map([[a.key, 99999]]))
    expect(track.mock.calls[0][0].position).toBe(10000)
  })
})

describe('search events', () => {
  it('sends a search only from one section, trimmed to 100 letters', () => {
    expect(eventSection('all')).toBeNull()
    expect(searchEvent('all', 'كامري')).toBeNull()
    expect(searchEvent('cars', '   ')).toBeNull()
    expect(searchEvent('cars', ' كامري ')).toEqual({ type: 'search', section: 'cars', query: 'كامري' })
    expect((searchEvent('parts', 'x'.repeat(150)) as { query: string }).query).toHaveLength(100)
  })

  it('sends only the filters the server keeps', () => {
    expect(filterApplyEvent('cars', {})).toBeNull()
    expect(filterApplyEvent('all', { minPrice: 5 })).toBeNull()
    expect(filterApplyEvent('buses', { minPrice: 100, maxPrice: Number.NaN, condition: 'USED', governorateId: 3 })).toEqual({
      type: 'filter_apply',
      section: 'buses',
      filters: { minPrice: 100, condition: 'USED', governorateId: 3 },
    })
  })
})
