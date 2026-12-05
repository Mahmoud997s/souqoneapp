import React from 'react'
import { render, fireEvent, cleanup } from '@testing-library/react-native'
import { router } from 'expo-router'
import { SearchCardDispatcher } from '../../screens/search/components/SearchCardDispatcher'
import {
  SEARCH_TYPES,
  SEARCH_ENTITY_TYPES,
  parseSearchTabParam,
  searchHitKey,
  dedupeSearchHits,
  entityTypeForTab,
} from '../../screens/search/searchTypes'

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}))

function mockCard(name: string) {
  return ({ item, onPress }: { item: { id: string }; onPress: () => void }) => {
    const { Pressable, Text } = require('react-native')
    return (
      <Pressable testID={`card-${name}-${item.id}`} onPress={onPress}>
        <Text>{name}</Text>
      </Pressable>
    )
  }
}
jest.mock('../../components/cars/CarCard', () => ({ CarCard: mockCard('car') }))
jest.mock('../../components/buses/BusCard', () => ({ BusCard: mockCard('bus') }))
jest.mock('../../components/cards/EquipCard', () => ({ EquipCard: mockCard('equipment') }))
jest.mock('../../components/parts/PartCard', () => ({ PartCard: mockCard('part') }))
jest.mock('../../components/services/ServiceCard', () => ({ ServiceCard: mockCard('service') }))
jest.mock('../../components/cards/OperatorCard', () => ({ OperatorCard: mockCard('operator') }))

describe('Search type registry (D-451 §2)', () => {
  afterEach(() => {
    cleanup()
    jest.clearAllMocks()
  })

  it('holds exactly the six searchable verticals and no jobs', () => {
    expect(SEARCH_ENTITY_TYPES).toEqual(['listings', 'parts', 'buses', 'equipment', 'services', 'operators'])
    expect(SEARCH_ENTITY_TYPES).not.toContain('jobs')
  })

  it.each([
    [{ _entityType: 'jobs', id: 'j1' }],
    [{ _entityType: 'transport', id: 't1' }],
    [{ id: 'no-type' }],
  ])('renders nothing for a hit outside the registry: %j', async (item) => {
    const { toJSON } = await render(<SearchCardDispatcher item={item} />)
    expect(toJSON()).toBeNull()
  })

  it('opens a car hit (`_entityType: listings`) on /cars/:id', async () => {
    const { getByTestId } = await render(<SearchCardDispatcher item={{ _entityType: 'listings', id: 'c1' }} />)
    fireEvent.press(getByTestId('card-car-c1'))
    expect(router.push).toHaveBeenCalledWith('/cars/c1')
  })

  it.each([
    ['buses', 'bus', '/buses/b1', 'b1'],
    ['equipment', 'equipment', '/equipment/e1', 'e1'],
    ['parts', 'part', '/parts/p1', 'p1'],
    ['services', 'service', '/services/s1', 's1'],
    ['operators', 'operator', '/equipment/operators/o1', 'o1'],
  ])('routes %s hits through the registry', async (type, card, route, id) => {
    const { getByTestId } = await render(<SearchCardDispatcher item={{ _entityType: type, id }} />)
    fireEvent.press(getByTestId(`card-${card}-${id}`))
    expect(router.push).toHaveBeenCalledWith(route)
  })

  it('ignores a deep-link `?category=jobs` (falls back to «الكل»)', () => {
    expect(parseSearchTabParam('jobs')).toBe('all')
    expect(parseSearchTabParam(['transport'])).toBe('all')
    expect(parseSearchTabParam(undefined)).toBe('all')
    expect(parseSearchTabParam('cars')).toBe('cars')
    expect(parseSearchTabParam('listings')).toBe('cars')
    expect(parseSearchTabParam('operators')).toBe('operators')
    expect(entityTypeForTab('cars')).toBe('listings')
    expect(entityTypeForTab('all')).toBeUndefined()
  })

  it('builds keys `${entityType}:${id}` that stay unique across types with the same id', () => {
    const hits = SEARCH_ENTITY_TYPES.map((type) => ({ _entityType: type, id: '42' }))
    const keys = hits.map(searchHitKey)
    expect(keys[0]).toBe('listings:42')
    expect(new Set(keys).size).toBe(hits.length)
  })

  it('de-duplicates the same hit across pages and keeps same id of different types', () => {
    const page1 = [{ _entityType: 'listings', id: '1' }, { _entityType: 'parts', id: '1' }]
    const page2 = [{ entityType: 'car', id: '1' }, { _entityType: 'buses', id: '2' }]
    const merged = dedupeSearchHits([...page1, ...page2])
    expect(merged.map(searchHitKey)).toEqual(['listings:1', 'parts:1', 'buses:2'])
  })

  it('labels heavy equipment «معدات ثقيلة»', () => {
    expect(SEARCH_TYPES.equipment.label).toBe('معدات ثقيلة')
  })
})
