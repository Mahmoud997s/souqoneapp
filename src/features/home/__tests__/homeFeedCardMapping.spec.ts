import { HOME_ROUTE_ENTITY, mapHomeCard } from '../components/HomeFeedCard'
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
})
