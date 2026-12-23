import React from 'react'
import { router } from 'expo-router'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { myListing } from '../__tests__/helpers/myListings'
import type { MyListingItem } from '../types/my-listings.types'
import { useMyListingsScreen } from './useMyListingsScreen'

const mockItems: MyListingItem[] = []
const mockRefetch = jest.fn().mockResolvedValue(undefined)

jest.mock('expo-router', () => require('../__tests__/helpers/mockExpoRouter').createExpoRouterMock({
  router: { push: jest.fn() },
}))
jest.mock('./useAllMyListings', () => ({
  useAllMyListings: () => ({ items: mockItems, isLoading: false, refetch: mockRefetch }),
}))

const queryClient = new QueryClient()
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
)

beforeEach(() => {
  jest.clearAllMocks()
  mockItems.splice(
    0,
    mockItems.length,
    myListing('cars', { id: 'car-1' }),
    myListing('operators', { id: 'op-on', isAvailableForWork: true }),
    myListing('operators', { id: 'op-off', isAvailableForWork: false }),
  )
})

describe('useMyListingsScreen', () => {
  it('counts every section, shows operators under their tab, and filters them by availability', async () => {
    const { result } = await renderHook(() => useMyListingsScreen(), { wrapper })
    expect(result.current.categoryCounts).toEqual(expect.objectContaining({ all: 3, cars: 1, operators: 2 }))
    expect(result.current.groupedSections.map(({ config }) => config.entityType)).toEqual(['car', 'operator'])

    await act(async () => result.current.handleSelectCategory('operators'))
    expect(result.current.filteredData.map(({ id }) => id)).toEqual(['op-on', 'op-off'])

    await act(async () => result.current.setActiveSubFilter('UNAVAILABLE_FOR_WORK'))
    expect(result.current.filteredData.map(({ id }) => id)).toEqual(['op-off'])

    await act(async () => result.current.handleSelectCategory('cars'))
    expect(result.current.activeSubFilter).toBe('all')
  })

  it('opens the listing of the card that was pressed', async () => {
    const { result } = await renderHook(() => useMyListingsScreen(), { wrapper })
    result.current.cards.onOpen(mockItems[0])
    expect(router.push).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(jest.mocked(router.push).mock.calls[0])).toContain('car-1')
  })

  it('gives the cards the same handlers on every render, so an unchanged card is not drawn again', async () => {
    const { result, rerender } = await renderHook(() => useMyListingsScreen(), { wrapper })
    const { cards } = result.current
    await rerender({})
    expect(result.current.cards).toBe(cards)
  })
})
