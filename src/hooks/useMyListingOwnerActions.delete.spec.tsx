import React from 'react'
import { renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useMyListingOwnerActions } from './useMyListingOwnerActions'
import { listingsApi } from '../api/listings'
import { busesApi } from '../api/buses'
import { equipmentApi } from '../api/equipment'
import { partsApi } from '../api/parts'
import { servicesApi } from '../api/services'
import { toastService } from '../store/toastStore'
import { showErrorDialog } from '../utils/showErrorDialog'
import { axiosOk } from '../__tests__/helpers/typedFixtures'
import { chooseFrom, myListing } from '../__tests__/helpers/myListings'

jest.mock('expo-router', () => require('../__tests__/helpers/mockExpoRouter').createExpoRouterMock({ router: { push: jest.fn() } }))
jest.mock('../api/listings', () => ({ listingsApi: { remove: jest.fn() } }))
jest.mock('../api/buses', () => ({ busesApi: { remove: jest.fn() } }))
jest.mock('../api/equipment', () => ({ equipmentApi: { remove: jest.fn() } }))
jest.mock('../api/parts', () => ({ partsApi: { remove: jest.fn() } }))
jest.mock('../api/services', () => ({ servicesApi: { remove: jest.fn() } }))
jest.mock('../store/toastStore', () => ({ toastService: { showActionSheet: jest.fn(), confirm: jest.fn(), show: jest.fn() } }))
jest.mock('../utils/showErrorDialog', () => ({ showErrorDialog: jest.fn() }))

const SECTIONS = [
  { section: 'car', rows: 'cars', mine: 'my-cars', remove: jest.mocked(listingsApi.remove), browse: 'car-listings-infinite', detail: 'listing' },
  { section: 'bus', rows: 'buses', mine: 'my-buses', remove: jest.mocked(busesApi.remove), browse: 'buses_infinite', detail: 'bus-detail' },
  { section: 'equipment', rows: 'equipment', mine: 'my-equipment', remove: jest.mocked(equipmentApi.remove), browse: 'equipment-infinite', detail: 'equipment-detail' },
  { section: 'part', rows: 'parts', mine: 'my-parts', remove: jest.mocked(partsApi.remove), browse: 'parts-infinite', detail: 'parts-detail' },
  { section: 'service', rows: 'services', mine: 'my-services', remove: jest.mocked(servicesApi.remove), browse: 'services-infinite', detail: 'services-detail' },
] as const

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

  async function confirmDelete(rows: (typeof SECTIONS)[number]['rows']) {
    const { result } = await renderHook(() => useMyListingOwnerActions(async () => undefined), { wrapper })
    result.current.openMenu(myListing(rows))
    chooseFrom(jest.mocked(toastService.showActionSheet).mock.calls[0][0], 'حذف')
    const confirm = jest.mocked(toastService.confirm).mock.calls[0][0]
    await act(async () => {
      await confirm.onConfirm?.()
    })
  }

  it.each(SECTIONS)('$section: every list that showed it reloads and its detail is dropped', async ({ rows, mine, remove, browse, detail }) => {
    const lists = [[browse, { page: 1 }], ['search-results', 'x'], ['search-autocomplete', 'x'], ['listings', undefined]]
    for (const key of lists) queryClient.setQueryData(key, [{ id: 'mine' }])
    queryClient.setQueryData([detail, 'mine'], { id: 'mine' })
    queryClient.setQueryData([mine], [{ id: 'mine' }, { id: 'other' }])

    await confirmDelete(rows)

    expect(remove).toHaveBeenCalledWith('mine')
    for (const key of lists) expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
    expect(queryClient.getQueryData([detail, 'mine'])).toBeUndefined()
    expect(queryClient.getQueryData([mine])).toEqual([{ id: 'other' }])
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'success', title: 'تم حذف الإعلان' })
  })

  it('takes the listing out of every page before the server answers', async () => {
    jest.mocked(listingsApi.remove).mockImplementationOnce(async () => {
      expect(queryClient.getQueryData(['my-cars'])).toEqual({ pages: [{ items: [{ id: 'other' }] }, { items: [] }], pageParams: [1, 2] })
      return axiosOk(undefined)
    })
    queryClient.setQueryData(['my-cars'], {
      pages: [{ items: [{ id: 'other' }] }, { items: [{ id: 'mine' }] }],
      pageParams: [1, 2],
    })

    await confirmDelete('cars')
    expect(toastService.show).toHaveBeenCalledWith({ kind: 'success', title: 'تم حذف الإعلان' })
  })

  it('puts the card back and keeps the lists when the server refuses', async () => {
    const refusal = { response: { status: 403 } }
    jest.mocked(partsApi.remove).mockRejectedValueOnce(refusal)
    queryClient.setQueryData(['parts-infinite'], [{ id: 'mine' }])
    queryClient.setQueryData(['my-parts'], [{ id: 'mine' }])

    await confirmDelete('parts')

    expect(queryClient.getQueryData(['my-parts'])).toEqual([{ id: 'mine' }])
    expect(queryClient.getQueryState(['parts-infinite'])?.isInvalidated).toBe(false)
    expect(showErrorDialog).toHaveBeenCalledWith(refusal, 'حدث خطأ أثناء الحذف')
  })
})
