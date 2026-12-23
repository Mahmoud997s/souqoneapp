import React from 'react'
import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { axiosOk } from '../helpers/typedFixtures'
import { getCardModel } from '../../components/cards/model/cardModel'
import { mapListingToCard } from '../../utils/mappers'
import { listingsApi } from '../../api/listings'
import { useInfiniteCarListings } from '../../hooks/useCarListings'

jest.mock('../../api/listings', () => ({
  listingsApi: { getAll: jest.fn() },
}))

/** Rows of GET /api/v1/listings: Prisma's decimals come as strings. */
const apiRows = [
  { id: 'car-1', title: 'تويوتا كامري', price: '4500', currency: 'OMR', dealType: 'SALE', governorateRef: { nameAr: 'مسقط' } },
  { id: 'car-2', title: 'كيا سبورتاج', price: '0', currency: 'OMR', dealType: 'SALE' },
]

const mockedGetAll = jest.mocked(listingsApi.getAll)

let client: QueryClient

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('car rows are mapped with mapListingToCard', () => {
  afterEach(() => client.clear())

  beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
    mockedGetAll.mockReset()
    const mockedFn: jest.Mock = mockedGetAll
    mockedFn.mockResolvedValue(axiosOk({ items: apiRows, meta: { total: 2, page: 1, limit: 30, totalPages: 1 } }))
  })

  it('useInfiniteCarListings returns mapped cards that keep the row as raw', async () => {
    const { result } = await renderHook(() => useInfiniteCarListings({ dealType: 'SALE' }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.pages[0]?.items).toEqual(apiRows.map((row) => mapListingToCard(row)))
    expect(result.current.data?.pages[0]?.items[1]?.raw).toBe(apiRows[1])
  })
})

it('a car with no price asks the buyer to get in touch, and never says it costs 0', () => {
  expect(getCardModel(mapListingToCard(apiRows[1])).priceLabel).toBe('تواصل للسعر')
})
