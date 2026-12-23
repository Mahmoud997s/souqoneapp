import React from 'react'
import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { servicesApi } from '../../api/services'
import { useInfiniteServices } from '../../hooks/useInfiniteServices'
import { ListContractError } from '../../utils/parseListEnvelope'

jest.mock('../../api/services', () => ({
  servicesApi: {
    getAll: jest.fn(),
    getById: jest.fn(),
  },
}))

jest.mock('../../utils/mappers', () => ({
  mapServiceToCard: (item: any) => ({
    id: item.id,
    title: item.title || item.name || item.id,
    raw: item,
  }),
}))

const mockedGetAll = jest.mocked(servicesApi.getAll)

let queryClient: QueryClient

function createWrapper() {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('Services Hooks with S1 parseListEnvelope Contract (D-262)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    queryClient?.clear()
  })

  describe('useInfiniteServices (infinite query hook)', () => {
    it('returns items, rawItems, and computes nextPage correctly when page < totalPages', async () => {
      mockedGetAll.mockResolvedValueOnce({
        data: {
          items: [{ id: 'svc-p1', title: 'تغيير زيوت' }],
          meta: { total: 30, page: 1, limit: 10, totalPages: 3 },
        },
      } as never)

      const { result } = await renderHook(() => useInfiniteServices({ limit: 10 }), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      const firstPage = result.current.data?.pages[0]
      expect(firstPage?.items).toHaveLength(1)
      expect(firstPage?.rawItems).toEqual([{ id: 'svc-p1', title: 'تغيير زيوت' }])
      expect(firstPage?.nextPage).toBe(2)
      expect(result.current.hasNextPage).toBe(true)
    })

    it('returns mapped items and nextPage undefined on direct array response', async () => {
      mockedGetAll.mockResolvedValueOnce({
        data: [{ id: 'svc-direct-1', title: 'صيانة مكيف' }],
      } as never)

      const { result } = await renderHook(() => useInfiniteServices({ limit: 10 }), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      const firstPage = result.current.data?.pages[0]
      expect(firstPage?.items).toHaveLength(1)
      expect(firstPage?.nextPage).toBeUndefined()
      expect(result.current.hasNextPage).toBe(false)
    })

    it('computes nextPage as undefined and hasNextPage false on last page', async () => {
      mockedGetAll.mockResolvedValueOnce({
        data: {
          items: [{ id: 'svc-p3' }],
          meta: { total: 30, page: 3, limit: 10, totalPages: 3 },
        },
      } as never)

      const { result } = await renderHook(() => useInfiniteServices({ limit: 10 }), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      const lastPage = result.current.data?.pages[0]
      expect(lastPage?.nextPage).toBeUndefined()
      expect(result.current.hasNextPage).toBe(false)
    })

    it('enters isError state when infinite query encounters null response', async () => {
      mockedGetAll.mockResolvedValueOnce({
        data: null,
      } as never)

      const { result } = await renderHook(() => useInfiniteServices({ limit: 10 }), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isError).toBe(true))
      expect(result.current.error).toBeInstanceOf(ListContractError)
    })

    it('enters isError state when infinite query encounters malformed object', async () => {
      mockedGetAll.mockResolvedValueOnce({
        data: { success: false, message: 'Bad Gateway' },
      } as never)

      const { result } = await renderHook(() => useInfiniteServices({ limit: 10 }), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isError).toBe(true))
      expect(result.current.error).toBeInstanceOf(ListContractError)
    })

    it('enters isError state when infinite query encounters primitive number', async () => {
      mockedGetAll.mockResolvedValueOnce({
        data: 999,
      } as never)

      const { result } = await renderHook(() => useInfiniteServices({ limit: 10 }), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isError).toBe(true))
      expect(result.current.error).toBeInstanceOf(ListContractError)
    })
  })
})
