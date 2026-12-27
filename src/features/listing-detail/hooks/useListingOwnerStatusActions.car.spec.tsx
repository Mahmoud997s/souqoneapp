import React from 'react'
import { act, renderHook } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { listingsApi } from '../../../api/listings'
import { useAuthStore } from '../../../store/authStore'
import { useHomeRemovedStore } from '../../../store/homeRemovedStore'
import { makeAuthUser } from '../../../__tests__/helpers/typedFixtures'
import type { OwnerActionId } from '../../../types/ownerActions.types'
import { useListingOwnerStatusActions, type OwnerStatusListing } from './useListingOwnerStatusActions'

jest.mock('../../../api/listings', () => ({ listingsApi: { updateStatus: jest.fn(), remove: jest.fn() } }))

async function ownerOf(listing: Partial<OwnerStatusListing>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const car = { id: 'car-1', version: 5, status: 'ACTIVE', dealType: 'SALE', ...listing } as OwnerStatusListing
  const { result } = await renderHook(() => useListingOwnerStatusActions('car', car), { wrapper })
  return { result, client }
}

beforeEach(() => {
  jest.clearAllMocks()
  useHomeRemovedStore.getState().clear()
  useAuthStore.setState({ user: makeAuthUser({ id: 'owner-1', phone: '+96891234567' }) })
  jest.mocked(listingsApi.updateStatus).mockResolvedValue({ data: {} } as never)
  jest.mocked(listingsApi.remove).mockResolvedValue({ data: {} } as never)
})

describe('the owner actions of a car', () => {
  it.each<[OwnerActionId, Partial<OwnerStatusListing>, string]>([
    ['markSold', { status: 'ACTIVE', dealType: 'SALE' }, 'mark-sold'],
    ['pause', { status: 'ACTIVE', dealType: 'RENTAL' }, 'archive'],
    ['stopSearch', { status: 'ACTIVE', dealType: 'WANTED' }, 'archive'],
    ['restore', { status: 'ARCHIVED' }, 'restore'],
    ['submit', { status: 'DRAFT' }, 'submit'],
  ])('sends %s with the version it read', async (actionId, listing, sent) => {
    const { result } = await ownerOf(listing)
    await act(async () => {
      await result.current.run(actionId)
    })
    expect(listingsApi.updateStatus).toHaveBeenCalledWith('car-1', sent, 5)
    expect(listingsApi.remove).not.toHaveBeenCalled()
  })

  it('drops a paused car from an open home, and shows it again once it is active', async () => {
    const { result: active } = await ownerOf({ status: 'ACTIVE', dealType: 'RENTAL' })
    await act(async () => {
      await active.current.run('pause')
    })
    expect(useHomeRemovedStore.getState().keys).toContain('CAR:car-1')

    const { result: paused } = await ownerOf({ status: 'ARCHIVED' })
    await act(async () => {
      await paused.current.run('restore')
    })
    expect(useHomeRemovedStore.getState().keys).not.toContain('CAR:car-1')
  })

  it('deletes the car and drops it from an open home', async () => {
    const { result } = await ownerOf({})
    await act(async () => {
      await result.current.run('delete')
    })
    expect(listingsApi.remove).toHaveBeenCalledWith('car-1')
    expect(useHomeRemovedStore.getState().keys).toContain('CAR:car-1')
  })

  it('reads the ad again when it changed elsewhere, and passes the refusal on', async () => {
    const conflict = { isAxiosError: true, response: { status: 409, data: {} } }
    jest.mocked(listingsApi.updateStatus).mockRejectedValue(conflict)
    const { result, client } = await ownerOf({ status: 'ARCHIVED' })
    const refetch = jest.spyOn(client, 'refetchQueries')
    await act(async () => {
      await expect(result.current.run('restore')).rejects.toBe(conflict)
    })
    expect(refetch).toHaveBeenCalledWith({ queryKey: ['listing', 'car-1'] })
  })
})
