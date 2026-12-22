import React from 'react'
import { renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useSearchLogic } from '../../hooks/useSearchLogic'
import { searchApi } from '../../api/search'
import { axiosOk } from '../helpers/typedFixtures'

let mockParams: Record<string, string> = {}

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => mockParams,
}))
jest.mock('../../api/search', () => ({
  searchApi: { search: jest.fn(), autocomplete: jest.fn() },
}))
jest.mock('../../hooks/useSearchHistory', () => ({
  useSearchHistory: () => ({ history: [], addSearch: jest.fn(), removeSearch: jest.fn(), clearHistory: jest.fn() }),
}))
jest.mock('../../hooks/useDebounce', () => ({
  useDebounce: <T,>(value: T) => value,
}))

function wrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

describe('useSearchLogic sends «متاح الآن» on the operators tab only (TASK 4b)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(searchApi.search).mockResolvedValue(
      axiosOk({ items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 1 } })
    )
  })

  it('the operators tab sends availableNow=true and shows its chip', async () => {
    mockParams = { category: 'operators', availableNow: 'true' }
    const { result } = await renderHook(() => useSearchLogic(), { wrapper })

    await waitFor(() => expect(searchApi.search).toHaveBeenCalled())
    expect(jest.mocked(searchApi.search).mock.calls[0][0]).toEqual(
      expect.objectContaining({ entityType: 'operators', availableNow: true })
    )
    expect(result.current.availableNow).toBe(true)
    expect(result.current.activeChips.map((chip) => chip.key)).toContain('availableNow')
  })

  it('another tab ignores the param', async () => {
    mockParams = { category: 'cars', availableNow: 'true' }
    const { result } = await renderHook(() => useSearchLogic(), { wrapper })

    await waitFor(() => expect(searchApi.search).toHaveBeenCalled())
    expect(jest.mocked(searchApi.search).mock.calls[0][0]).not.toHaveProperty('availableNow')
    expect(result.current.availableNow).toBe(false)
  })
})
