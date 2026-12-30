import React from 'react'
import { renderHook, waitFor, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useIsFavoriteId } from './useFavoriteIds'
import { favoritesApi } from '../../api/favorites'
import { useAuthStore } from '../../store/authStore'

jest.mock('../../api/favorites', () => ({
  favoritesApi: {
    ids: jest.fn(),
  },
}))

describe('useIsFavoriteId', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ isLoggedIn: false })
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 0,
        },
      },
    })
  })

  afterEach(() => {
    queryClient.clear()
    cleanup()
  })

  function createWrapper() {
    return ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }

  it('asks for nothing and knows nothing while logged out', async () => {
    const { result } = await renderHook(() => useIsFavoriteId('LISTING:c1'), { wrapper: createWrapper() })

    expect(result.current).toBeUndefined()
    expect(favoritesApi.ids).not.toHaveBeenCalled()
  })

  it('reads the list once and answers for each listing by its own key', async () => {
    useAuthStore.setState({ isLoggedIn: true })
    ;(favoritesApi.ids as jest.Mock).mockResolvedValueOnce({
      data: ['BUS_LISTING:b1', 'LISTING:c1'],
    })

    const { result } = await renderHook(
      () => [useIsFavoriteId('BUS_LISTING:b1'), useIsFavoriteId('LISTING:c1'), useIsFavoriteId('BUS_LISTING:other')],
      { wrapper: createWrapper() },
    )

    await waitFor(() => {
      expect(result.current).toEqual([true, true, false])
    })
    expect(favoritesApi.ids).toHaveBeenCalledTimes(1)
  })
})
