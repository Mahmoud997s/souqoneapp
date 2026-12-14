import { HOME_ROUTE_ENTITY } from '../components/HomeFeedCard'
import { homeCardPhoto, mapHomeCard } from '../utils/homeCardMapping'
import { detailRoute } from '../../../navigation/listingRoutes'
import { HOME_FEED_ENTITY_TYPES } from '../api/homeFeedTypes'

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }))

describe('mapHomeCard', () => {
  it('draws every entity type with its own section mapper', () => {
    for (const t of HOME_FEED_ENTITY_TYPES) {
      const mapped = mapHomeCard(t, { id: `x-${t}`, title: 'عنوان', price: 100, images: [] })
      expect(mapped?.id).toBe(`x-${t}`)
    }
  })

  it('draws nothing for a card it cannot read, instead of crashing the list', () => {
    expect(mapHomeCard('CAR', null as any)).toBeNull()
    expect(mapHomeCard('JOB' as any, { id: '1' })).toBeNull()
  })

  it('opens each type on its own detail page', () => {
    expect(detailRoute(HOME_ROUTE_ENTITY.CAR, '1')).toBe('/cars/1')
    expect(detailRoute(HOME_ROUTE_ENTITY.BUS, '1')).toBe('/buses/1')
    expect(detailRoute(HOME_ROUTE_ENTITY.EQUIPMENT, '1')).toBe('/equipment/1')
    expect(detailRoute(HOME_ROUTE_ENTITY.OPERATOR, '1')).toBe('/equipment/operators/1')
    expect(detailRoute(HOME_ROUTE_ENTITY.PART, '1')).toBe('/parts/1')
    expect(detailRoute(HOME_ROUTE_ENTITY.SERVICE, '1')).toBe('/services/1')
  })

  it('maps each card the server sent once and reuses the result', () => {
    const card = { id: 'c1', title: 'عنوان', price: 100, images: [] }
    const first = mapHomeCard('CAR', card)
    expect(mapHomeCard('CAR', card)).toBe(first)
    expect(mapHomeCard('CAR', { ...card })).not.toBe(first)
  })

  it('finds the first photo a card shows', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/w_400/a.jpg'
    expect(homeCardPhoto('CAR', { id: 'p1', title: 't', images: [{ url }] })).toBe(url)
    expect(homeCardPhoto('OPERATOR', { id: 'o1', title: 't', profileImageUrl: url, images: [] })).toBe(url)
    expect(homeCardPhoto('CAR', { id: 'p2', title: 't', images: [] })).toBeUndefined()
  })
})
