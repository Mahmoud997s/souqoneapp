import React from 'react'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MY_LISTING_ENTITY_QUERY_KEYS, useMyListingOwnerActions } from './useMyListingOwnerActions'
import { listingsApi } from '../api/listings'
import { busesApi } from '../api/buses'
import { equipmentApi } from '../api/equipment'
import { partsApi } from '../api/parts'
import { servicesApi } from '../api/services'
import { toastService } from '../store/toastStore'
import { showErrorDialog } from '../utils/showErrorDialog'
import type { MyListingItem } from '../types/my-listings.types'
import type { OwnerStatusSection } from '../utils/listing-status/ownerStatusCommands'

jest.mock('../api/listings', () => ({ listingsApi: { remove: jest.fn() } }))
jest.mock('../api/buses', () => ({ busesApi: { remove: jest.fn() } }))
jest.mock('../api/equipment', () => ({ equipmentApi: { remove: jest.fn() } }))
jest.mock('../api/parts', () => ({ partsApi: { remove: jest.fn() } }))
jest.mock('../api/services', () => ({ servicesApi: { remove: jest.fn() } }))
jest.mock('../store/toastStore', () => ({ toastService: { confirm: jest.fn(), show: jest.fn() } }))
jest.mock('../utils/showErrorDialog', () => ({ showErrorDialog: jest.fn() }))

const SECTIONS: { section: OwnerStatusSection; remove: jest.Mock; browse: string; detail: string }[] = [
  { section: 'car', remove: jest.mocked(listingsApi.remove), browse: 'car-listings-infinite', detail: 'listing' },
  { section: 'bus', remove: jest.mocked(busesApi.remove), browse: 'buses_infinite', detail: 'bus-detail' },
  { section: 'equipment', remove: jest.mocked(equipmentApi.remove), browse: 'equipment-infinite', detail: 'equipment-detail' },
  { section: 'part', remove: jest.mocked(partsApi.remove), browse: 'parts-infinite', detail: 'parts-detail' },
  { section: 'service', remove: jest.mocked(servicesApi.remove), browse: 'services-infinite', detail: 'services-detail' },
]

const itemOf = (section: OwnerStatusSection): MyListingItem => ({
  id: 'mine',
  entityType: section,
  normalizedStatus: 'active',
  rawStatus: 'ACTIVE',
  title: 'إعلان',
  updatedAt: '2026-12-22T00:00:00.000Z',
  raw: { id: 'mine' },
})

describe('my listings: deleting a listing', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    queryClient = new QueryClient()
  })
  afterEach(() => queryClient.clear())

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  async function confirmDelete(section: OwnerStatusSection) {
    const { result } = await renderHook(() => useMyListingOwnerActions(), { wrapper })
    result.current.handleDelete(itemOf(section))
    const confirm = jest.mocked(toastService.confirm).mock.calls[0][0]
    await act(async () => {
      await confirm.onConfirm?.()
    })
  }

  it.each(SECTIONS)('$section: every list that showed it reloads and its detail is dropped', async ({ section, remove, browse, detail }) => {
    const lists = [[browse, { page: 1 }], ['search-results', 'x'], ['search-autocomplete', 'x'], ['listings', undefined]]
    for (const key of lists) queryClient.setQueryData(key, [{ id: 'mine' }])
    queryClient.setQueryData([detail, 'mine'], { id: 'mine' })
    queryClient.setQueryData(MY_LISTING_ENTITY_QUERY_KEYS[section], [{ id: 'mine' }, { id: 'other' }])

    await confirmDelete(section)

    expect(remove).toHaveBeenCalledWith('mine')
    for (const key of lists) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryData([detail, 'mine'])).toBeUndefined()
    expect(queryClient.getQueryData(MY_LISTING_ENTITY_QUERY_KEYS[section])).toEqual([{ id: 'other' }])
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'success', title: 'تم حذف الإعلان' })
  })

  it('puts the card back and keeps the lists when the server refuses', async () => {
    const refusal = { response: { status: 403 } }
    jest.mocked(partsApi.remove).mockRejectedValueOnce(refusal)
    queryClient.setQueryData(['parts-infinite'], [{ id: 'mine' }])
    queryClient.setQueryData(['my-parts'], [{ id: 'mine' }])

    await confirmDelete('part')

    expect(queryClient.getQueryData(['my-parts'])).toEqual([{ id: 'mine' }])
    expect(queryClient.getQueryState(['parts-infinite'])?.isInvalidated).toBe(false)
    expect(showErrorDialog).toHaveBeenCalledWith(refusal, 'حدث خطأ أثناء الحذف')
  })
})
