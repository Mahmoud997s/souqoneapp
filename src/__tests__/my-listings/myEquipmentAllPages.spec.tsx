/**
 * My listings must reach every equipment listing, not only the first 20.
 * The backend's GET /equipment/my is paged ({ items, meta }, 20 per page by default),
 * the same as cars, buses and services, so the screen has to load the next pages
 * when the owner scrolls, in the "equipment" tab and in "all".
 */
import React from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { equipmentApi } from '../../api/equipment'
import { useAllMyListings } from '../../hooks/useAllMyListings'
import { useMyListingsScreen } from '../../hooks/useMyListingsScreen'

const emptyPage = { data: { items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } } }

jest.mock('../../api/listings', () => ({ listingsApi: { getMy: jest.fn(async () => emptyPage) } }))
type BusRow = { id: string; title: string; status: string; dealType: string; hasContract: boolean; price: number }
const busPage = (items: BusRow[]) => ({
  data: { items, meta: { page: 1, limit: 20, total: items.length, totalPages: items.length > 0 ? 1 : 0 } },
})
const mockBusesGetMy = jest.fn(async () => busPage([]))
jest.mock('../../api/buses', () => ({ busesApi: { getMy: () => mockBusesGetMy() } }))
jest.mock('../../api/services', () => ({ servicesApi: { getMy: jest.fn(async () => emptyPage) } }))
jest.mock('../../api/parts', () => ({ partsApi: { getMy: jest.fn(async () => ({ data: [] })) } }))
jest.mock('../../api/equipment', () => ({ equipmentApi: { getMy: jest.fn() } }))

const mockedGetMy = jest.mocked(equipmentApi.getMy)

const row = (n: number) => ({ id: `eq-${n}`, title: `معدة ${n}`, status: 'ACTIVE', dealType: 'SALE', price: 100 })

function page(pageNo: number, totalPages: number, ids: number[]) {
  return { data: { items: ids.map(row), meta: { page: pageNo, limit: 20, total: 25, totalPages } } }
}

let queryClient: QueryClient

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

const firstPageIds = Array.from({ length: 20 }, (_, i) => i + 1)
const secondPageIds = [21, 22, 23, 24, 25]

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  mockedGetMy.mockReset()
  mockedGetMy.mockImplementation((async (params?: { page?: number }) =>
    params?.page === 2 ? page(2, 2, secondPageIds) : page(1, 2, firstPageIds)) as never)
})

afterEach(() => queryClient.clear())

const equipmentIds = (items: { entityType: string; id: string }[]) =>
  items.filter((i) => i.entityType === 'equipment').map((i) => i.id)

describe('my listings loads every equipment page', () => {
  it('asks the backend for page 1 with a page size', async () => {
    await renderHook(() => useAllMyListings('equipment'), { wrapper })
    await waitFor(() => expect(mockedGetMy).toHaveBeenCalled())
    expect(mockedGetMy).toHaveBeenCalledWith({ page: 1, limit: 20 })
  })

  it.each(['equipment', 'all'])('the "%s" tab says there is a next page and loads it', async (tab) => {
    const { result } = await renderHook(() => useAllMyListings(tab), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(equipmentIds(result.current.items)).toHaveLength(20)
    expect(result.current.hasNextPage).toBe(true)

    await act(async () => result.current.fetchNextPage())

    await waitFor(() => expect(equipmentIds(result.current.items)).toHaveLength(25))
    expect(mockedGetMy).toHaveBeenCalledWith({ page: 2, limit: 20 })
    expect(equipmentIds(result.current.items)).toContain('eq-25')
    expect(result.current.hasNextPage).toBe(false)
  })

  it('the cars tab does not load equipment pages', async () => {
    const { result } = await renderHook(() => useAllMyListings('cars'), { wrapper })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(async () => result.current.fetchNextPage())
    await new Promise((r) => setTimeout(r, 20))
    expect(mockedGetMy).not.toHaveBeenCalledWith({ page: 2, limit: 20 })
  })

  it('buses tab: SALE sub-filter shows both plain sale and sale with contract; SALE_WITH_CONTRACT shows only contract', async () => {
    mockBusesGetMy.mockResolvedValueOnce(
      busPage([
        { id: 'b-plain', title: 'باص بيع', status: 'ACTIVE', dealType: 'SALE', hasContract: false, price: 10000 },
        { id: 'b-contract', title: 'باص بعقد', status: 'ACTIVE', dealType: 'SALE', hasContract: true, price: 15000 },
      ]),
    )

    const { result } = await renderHook(() => useMyListingsScreen(), { wrapper })
    await act(async () => {
      result.current.handleSelectCategory('buses')
    })

    await waitFor(() => {
      expect(result.current.filteredData.map((i) => i.id)).toEqual(['b-plain', 'b-contract'])
    })

    await act(async () => {
      result.current.setActiveSubFilter('SALE')
    })
    expect(result.current.filteredData.map((i) => i.id)).toEqual(['b-plain', 'b-contract'])

    await act(async () => {
      result.current.setActiveSubFilter('SALE_WITH_CONTRACT')
    })
    expect(result.current.filteredData.map((i) => i.id)).toEqual(['b-contract'])
  })
})
