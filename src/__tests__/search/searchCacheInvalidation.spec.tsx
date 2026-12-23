import React from 'react'
import { render, renderHook, cleanup, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { searchQueryKeys, invalidateSearchCaches } from '../../hooks/searchQueryKeys'
import { invalidateCarListingQueries } from '../../utils/listing-detail/queryKeys'
import { invalidateBusListingQueries } from '../../utils/listing-detail/busQueryKeys'
import { invalidateEquipmentListingQueries } from '../../utils/listing-detail/equipmentQueryKeys'
import { invalidateOperatorListingQueries } from '../../utils/listing-detail/operatorQueryKeys'
import { invalidatePartListingQueries } from '../../utils/listing-detail/partQueryKeys'
import { invalidateServiceListingQueries } from '../../utils/listing-detail/serviceQueryKeys'
import { DetailStates } from '../../components/listing-detail/DetailStates'
import { useMyListingOwnerActions } from '../../hooks/useMyListingOwnerActions'
import { listingsApi } from '../../api/listings'
import { toastService, type DecisionConfig } from '../../store/toastStore'
import { chooseFrom, myListing } from '../helpers/myListings'

function spyClient() {
  const queryClient = new QueryClient()
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries').mockResolvedValue(undefined)
  jest.spyOn(queryClient, 'refetchQueries').mockResolvedValue(undefined)
  return { queryClient, invalidate }
}

function expectSearchDropped(invalidate: jest.SpyInstance) {
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['search-results'] })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['search-autocomplete'] })
}

describe('Search cache helper (D-451 §7)', () => {
  afterEach(() => cleanup())

  it('keys and helper drop results and autocomplete by prefix', async () => {
    expect(searchQueryKeys.results()).toEqual(['search-results'])
    expect(searchQueryKeys.autocomplete()).toEqual(['search-autocomplete'])
    expect(searchQueryKeys.resultsCount({ limit: 1 }).slice(0, 1)).toEqual(['search-results'])
    const { queryClient, invalidate } = spyClient()
    await invalidateSearchCaches(queryClient)
    expectSearchDropped(invalidate)
  })

  it.each([
    ['car', invalidateCarListingQueries],
    ['bus', invalidateBusListingQueries],
    ['equipment', invalidateEquipmentListingQueries],
    ['operator', invalidateOperatorListingQueries],
    ['part', invalidatePartListingQueries],
    ['service', invalidateServiceListingQueries],
  ])('the %s invalidator drops search caches', async (_name, invalidator) => {
    const { queryClient, invalidate } = spyClient()
    await invalidator(queryClient, 'id-1', { removeDetail: true })
    expectSearchDropped(invalidate)
  })

  it('a not-found detail state drops search caches once', async () => {
    const { queryClient, invalidate } = spyClient()
    await render(
      <QueryClientProvider client={queryClient}>
        <DetailStates kind="notFound" onBack={jest.fn()} />
      </QueryClientProvider>
    )
    await act(async () => {})
    expectSearchDropped(invalidate)
    expect(invalidate).toHaveBeenCalledTimes(2)
  })

  it('other detail states do not touch search caches', async () => {
    const { queryClient, invalidate } = spyClient()
    await render(
      <QueryClientProvider client={queryClient}>
        <DetailStates kind="offline" onRetry={jest.fn()} onBack={jest.fn()} />
      </QueryClientProvider>
    )
    await act(async () => {})
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('deleting from My Listings drops search caches', async () => {
    const { queryClient, invalidate } = spyClient()
    const menuSpy = jest.spyOn(toastService, 'showActionSheet').mockImplementation(() => {})
    const confirmSpy = jest.spyOn(toastService, 'confirm').mockImplementation(() => {})
    const removeSpy = jest.spyOn(listingsApi, 'remove').mockResolvedValue({} as never)
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result } = await renderHook(() => useMyListingOwnerActions(async () => undefined), { wrapper })
    await act(async () => {
      result.current.openMenu(myListing('cars', { id: 'car-1' }))
      chooseFrom(menuSpy.mock.calls[0][0], 'حذف')
    })
    const config = confirmSpy.mock.calls[0][0] as DecisionConfig
    await act(async () => {
      await config.onConfirm()
    })
    expect(removeSpy).toHaveBeenCalledWith('car-1')
    expectSearchDropped(invalidate)
    menuSpy.mockRestore()
    confirmSpy.mockRestore()
    removeSpy.mockRestore()
  })
})
