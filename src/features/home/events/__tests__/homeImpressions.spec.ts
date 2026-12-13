import { card } from '../../__tests__/fixtures'
import type { HomeRow } from '../../utils/buildHomeRows'
import { createHomeImpressionTracker, feedPositions, type ImpressionEntry } from '../homeImpressions'
import { eventSection, filterApplyEvent, searchEvent } from '../searchEvents'

const a = card('a', 'large')
const b = card('b', 'small')
const c = card('c', 'small')
const op1 = card('o1', 'large', 'OPERATOR')
const op2 = card('o2', 'large', 'OPERATOR')

const rows: HomeRow[] = [
  { type: 'large', key: 'r1', item: a },
  { type: 'pair', key: 'r2', items: [b, c] },
  { type: 'strip', key: 's1', strip: { type: 'nearby_services', title: 't', items: [] } as never },
  { type: 'operators', key: 'ops', items: [op1, op2] },
]

const stripEntry = (id: string, position: number): ImpressionEntry => ({ entityType: 'SERVICE', id, position, source: 'home_strip' })

describe('feed positions', () => {
  it('counts the cards in the order they come, strips counted inside their strip', () => {
    const p = feedPositions(rows)
    expect([p.get(a.key), p.get(b.key), p.get(c.key), p.get(op1.key), p.get(op2.key)]).toEqual([0, 1, 2, 3, 4])
  })
})

describe('home impressions (plan 6.4)', () => {
  it('counts each card once per session, with its place and the session', () => {
    const track = jest.fn()
    const t = createHomeImpressionTracker(track)
    t.setSession('sess-1')
    const p = feedPositions(rows)
    t.setVisibleRows(rows.slice(0, 2), p)
    t.setVisibleRows(rows.slice(0, 2), p)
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
    t.setVisibleRows(rows.slice(0, 1), p)
    expect(track).toHaveBeenCalledTimes(4)
  })

  it('counts nothing before the feed has a session', () => {
    const track = jest.fn()
    const t = createHomeImpressionTracker(track)
    t.setVisibleRows(rows, feedPositions(rows))
    expect(track).not.toHaveBeenCalled()
  })

  it('counts a slider card only while its row is on screen', () => {
    const track = jest.fn()
    const t = createHomeImpressionTracker(track)
    t.setSession('s')
    t.setSliderCards('s1', [stripEntry('x', 0)])
    expect(track).not.toHaveBeenCalled()

    t.setVisibleRows([rows[2]], new Map())
    expect(track).toHaveBeenCalledWith(expect.objectContaining({ entityId: 'x', source: 'home_strip', position: 0 }))

    t.setSliderCards('s1', [stripEntry('x', 0), stripEntry('y', 1)])
    expect(track).toHaveBeenCalledTimes(2)

    t.setVisibleRows([], new Map())
    t.setSliderCards('s1', [stripEntry('z', 2)])
    expect(track).toHaveBeenCalledTimes(2)
  })

  it('keeps the place within what the server takes', () => {
    const track = jest.fn()
    const t = createHomeImpressionTracker(track)
    t.setSession('s')
    t.setVisibleRows([rows[0]], new Map([[a.key, 99999]]))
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
