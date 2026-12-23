import React from 'react'
import { View, TouchableOpacity, Text } from 'react-native'
import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useFavoriteToggle } from './useFavoriteToggle'
import { FAVORITE_IDS_QUERY_KEY } from './useFavoriteIds'
import { favoritesApi } from '../../api/favorites'
import { useAuthStore } from '../../store/authStore'
import { useToastStore } from '../../store/toastStore'

const mockPush = jest.fn()
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

jest.mock('../../api/favorites', () => ({
  favoritesApi: {
    add: jest.fn(),
    ids: jest.fn(),
  },
}))

jest.mock('../../store/dialogStore', () => ({
  dialogService: {
    alert: jest.fn(),
  },
}))

function TestToggleHarness({
  entityType = 'BUS_LISTING',
  id = 'bus-777',
  initialIsFavorite = false,
  title = 'حافلة مرسيدس 2024',
}: {
  entityType?: string
  id?: string
  initialIsFavorite?: boolean
  title?: string
}) {
  const { isFavorite, isBusy, toggle } = useFavoriteToggle(
    entityType,
    id,
    initialIsFavorite,
    { title }
  )

  return (
    <View>
      <TouchableOpacity testID="fav-btn" onPress={toggle}>
        <Text testID="fav-status">{isFavorite ? 'FAVORITED' : 'UNFAVORITED'}</Text>
        <Text testID="busy-status">{isBusy ? 'BUSY' : 'IDLE'}</Text>
      </TouchableOpacity>
    </View>
  )
}

describe('useFavoriteToggle (Feature Module)', () => {
  let queryClient: QueryClient
  let serverSet: Set<string>

  beforeEach(() => {
    jest.clearAllMocks()
    mockPush.mockClear()
    useToastStore.setState({ current: null })
    useAuthStore.setState({ isLoggedIn: true })
    serverSet = new Set<string>()
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false },
      },
    })
    ;(favoritesApi.ids as jest.Mock).mockImplementation(async () => ({
      data: Array.from(serverSet),
    }))
  })

  afterEach(() => {
    queryClient.clear()
    cleanup()
  })

  it('optimistically adds key to cache and shows success toast after server confirmation', async () => {
    let resolveAdd: (val: any) => void = () => {}
    ;(favoritesApi.add as jest.Mock).mockReturnValue(
      new Promise((res) => {
        resolveAdd = res
      })
    )

    await render(
      <QueryClientProvider client={queryClient}>
        <TestToggleHarness initialIsFavorite={false} />
      </QueryClientProvider>
    )

    expect(screen.getByText('UNFAVORITED')).toBeTruthy()

    // Tap to add
    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })

    // Optimistic flip to FAVORITED & BUSY
    expect(screen.getByText('FAVORITED')).toBeTruthy()
    expect(screen.getByText('BUSY')).toBeTruthy()

    // Cache updated optimistically
    const cachedIds = queryClient.getQueryData<Set<string>>(FAVORITE_IDS_QUERY_KEY)
    expect(cachedIds?.has('BUS_LISTING:bus-777')).toBe(true)

    // No toast yet before server confirms
    expect(useToastStore.getState().current).toBeNull()

    // Server confirms addition
    serverSet.add('BUS_LISTING:bus-777')
    await act(async () => {
      resolveAdd({ data: { favorited: true } })
    })

    await waitFor(() => {
      expect(screen.getByText('IDLE')).toBeTruthy()
    })
    expect(screen.getByText('FAVORITED')).toBeTruthy()

    // Success toast shown with title
    const currentToast = useToastStore.getState().current
    expect(currentToast).not.toBeNull()
    expect(currentToast?.kind).toBe('success')
    expect(currentToast?.title).toBe('تمت إضافة الإعلان إلى المفضلة')
    expect(currentToast?.message).toBe('حافلة مرسيدس 2024')
    expect(favoritesApi.add).toHaveBeenCalledTimes(1)
  })

  it('optimistically removes key from cache and shows removal toast after server confirmation', async () => {
    // Seed ids cache with bus-777
    serverSet.add('BUS_LISTING:bus-777')
    queryClient.setQueryData<Set<string>>(
      FAVORITE_IDS_QUERY_KEY,
      new Set(['BUS_LISTING:bus-777'])
    )

    let resolveAdd: (val: any) => void = () => {}
    ;(favoritesApi.add as jest.Mock).mockReturnValue(
      new Promise((res) => {
        resolveAdd = res
      })
    )

    await render(
      <QueryClientProvider client={queryClient}>
        <TestToggleHarness initialIsFavorite={true} />
      </QueryClientProvider>
    )

    expect(screen.getByText('FAVORITED')).toBeTruthy()

    // Tap to remove
    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })

    // Optimistic flip to UNFAVORITED
    expect(screen.getByText('UNFAVORITED')).toBeTruthy()
    const cachedIds = queryClient.getQueryData<Set<string>>(FAVORITE_IDS_QUERY_KEY)
    expect(cachedIds?.has('BUS_LISTING:bus-777')).toBe(false)

    // Server confirms removal
    serverSet.delete('BUS_LISTING:bus-777')
    await act(async () => {
      resolveAdd({ data: { favorited: false } })
    })

    await waitFor(() => {
      expect(screen.getByText('IDLE')).toBeTruthy()
    })

    const currentToast = useToastStore.getState().current
    expect(currentToast).not.toBeNull()
    expect(currentToast?.kind).toBe('neutral')
    expect(currentToast?.title).toBe('تمت إزالة الإعلان من المفضلة')
    expect(currentToast?.message).toBe('حافلة مرسيدس 2024')
  })

  it('rolls back state, displays Arabic error alert, and shows NO toast on API error', async () => {
    let rejectAdd: (err: any) => void = () => {}
    ;(favoritesApi.add as jest.Mock).mockReturnValue(
      new Promise((_, rej) => {
        rejectAdd = rej
      })
    )

    await render(
      <QueryClientProvider client={queryClient}>
        <TestToggleHarness initialIsFavorite={false} />
      </QueryClientProvider>
    )

    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })

    expect(screen.getByText('FAVORITED')).toBeTruthy()
    expect(screen.getByText('BUSY')).toBeTruthy()

    // API fails
    await act(async () => {
      rejectAdd(new Error('Network error'))
    })

    await waitFor(() => {
      expect(screen.getByText('IDLE')).toBeTruthy()
      expect(screen.getByText('UNFAVORITED')).toBeTruthy()
    })

    // Rollback confirmed
    const cachedIds = queryClient.getQueryData<Set<string>>(FAVORITE_IDS_QUERY_KEY)
    expect(cachedIds?.has('BUS_LISTING:bus-777')).toBe(false)

    // Error toast shown once
    expect(useToastStore.getState().current).toMatchObject({
      kind: 'error',
      title: 'تعذّر تحديث المفضلة، حاول مرة أخرى',
    })
  })

  it('rolls back state and displays session expired copy on 401 unauthorized', async () => {
    const error401 = new Error('Unauthorized') as any
    error401.isAxiosError = true
    error401.response = { status: 401, data: { message: 'Unauthorized' } }

    ;(favoritesApi.add as jest.Mock).mockRejectedValueOnce(error401)

    await render(
      <QueryClientProvider client={queryClient}>
        <TestToggleHarness initialIsFavorite={false} />
      </QueryClientProvider>
    )

    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })

    await waitFor(() => {
      expect(screen.getByText('UNFAVORITED')).toBeTruthy()
      expect(screen.getByText('IDLE')).toBeTruthy()
    })

    expect(useToastStore.getState().current).toMatchObject({
      kind: 'error',
      title: expect.stringContaining('انتهت صلاحية الجلسة'),
    })
  })

  it('rolls back state and stays completely silent (no alert) on request cancellation', async () => {
    const cancelErr = new Error('canceled') as any
    cancelErr.isAxiosError = true
    cancelErr.code = 'ERR_CANCELED'

    ;(favoritesApi.add as jest.Mock).mockRejectedValueOnce(cancelErr)

    await render(
      <QueryClientProvider client={queryClient}>
        <TestToggleHarness initialIsFavorite={false} />
      </QueryClientProvider>
    )

    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })

    await waitFor(() => {
      expect(screen.getByText('UNFAVORITED')).toBeTruthy()
      expect(screen.getByText('IDLE')).toBeTruthy()
    })

    // Silent in UI - no alert called
    expect(useToastStore.getState().current).toBeNull()
  })

  it('rolls back state and displays backend Arabic message on 400 validation', async () => {
    const error400 = new Error('Bad Request') as any
    error400.isAxiosError = true
    error400.response = { status: 400, data: { message: 'لا يمكن إضافة إعلان محذوف إلى المفضلة' } }

    ;(favoritesApi.add as jest.Mock).mockRejectedValueOnce(error400)

    await render(
      <QueryClientProvider client={queryClient}>
        <TestToggleHarness initialIsFavorite={false} />
      </QueryClientProvider>
    )

    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })

    await waitFor(() => {
      expect(screen.getByText('UNFAVORITED')).toBeTruthy()
      expect(screen.getByText('IDLE')).toBeTruthy()
    })

    expect(useToastStore.getState().current).toMatchObject({
      kind: 'error',
      title: 'لا يمكن إضافة إعلان محذوف إلى المفضلة',
    })
  })

  it('ignores duplicate presses while in-flight', async () => {
    let resolveAdd: (val: any) => void = () => {}
    ;(favoritesApi.add as jest.Mock).mockReturnValue(
      new Promise((res) => {
        resolveAdd = res
      })
    )

    await render(
      <QueryClientProvider client={queryClient}>
        <TestToggleHarness initialIsFavorite={false} />
      </QueryClientProvider>
    )

    // Tap once
    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })
    expect(favoritesApi.add).toHaveBeenCalledTimes(1)

    // Rapid second tap
    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })
    expect(favoritesApi.add).toHaveBeenCalledTimes(1)

    // Resolve API
    await act(async () => {
      resolveAdd({ data: { favorited: true } })
    })

    await waitFor(() => {
      expect(screen.getByText('IDLE')).toBeTruthy()
    })
  })

  it('redirects guest to login without modifying cache or calling API', async () => {
    useAuthStore.setState({ isLoggedIn: false })

    await render(
      <QueryClientProvider client={queryClient}>
        <TestToggleHarness initialIsFavorite={false} />
      </QueryClientProvider>
    )

    await act(async () => {
      fireEvent.press(screen.getByTestId('fav-btn'))
    })

    expect(favoritesApi.add).not.toHaveBeenCalled()
    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining('/(auth)/login')
    )
    expect(useToastStore.getState().current).toBeNull()
  })

  describe('several hearts at once', () => {
    const idsInCache = () => [...(queryClient.getQueryData<Set<string>>(FAVORITE_IDS_QUERY_KEY) ?? [])]

    /** Answers each listing's tap when the test says so. */
    function heldTaps() {
      const taps = new Map<string, { accept: () => void; refuse: () => void }>()
      ;(favoritesApi.add as jest.Mock).mockImplementation(
        (type: string, id: string) =>
          new Promise((resolve, reject) => {
            taps.set(id, {
              accept: () => {
                serverSet.add(`${type}:${id}`)
                resolve({ data: { favorited: true } })
              },
              refuse: () => reject(new Error('Network error')),
            })
          })
      )
      return (id: string) => {
        const tap = taps.get(id)
        if (!tap) throw new Error(`${id} was not tapped`)
        return tap
      }
    }

    function Heart({ id, onRender }: { id: string; onRender?: () => void }) {
      const { isFavorite, isBusy, toggle } = useFavoriteToggle('LISTING', id)
      onRender?.()
      return (
        <TouchableOpacity testID={`heart-${id}`} onPress={toggle}>
          <Text testID={`state-${id}`}>{`${isFavorite ? 'ON' : 'OFF'} ${isBusy ? 'BUSY' : 'IDLE'}`}</Text>
        </TouchableOpacity>
      )
    }

    const inProvider = (children: React.ReactNode) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const tap = (id: string) => act(async () => fireEvent.press(screen.getByTestId(`heart-${id}`)))
    const stateOf = (id: string) => screen.getByTestId(`state-${id}`).props.children

    it('takes back only the heart that failed', async () => {
      const answer = heldTaps()
      await render(inProvider(<><Heart id="a" /><Heart id="b" /></>))
      await tap('a')
      await tap('b')

      await act(async () => answer('a').refuse())

      expect([stateOf('a'), stateOf('b')]).toEqual(['OFF IDLE', 'ON BUSY'])
      await act(async () => answer('b').accept())
      await waitFor(() => expect(stateOf('b')).toBe('ON IDLE'))
    })

    it('takes back the failed listing after the card moved on to another one, and says so', async () => {
      const answer = heldTaps()
      const { rerender } = await render(inProvider(<Heart id="a" />))
      await tap('a')
      expect(idsInCache()).toEqual(['LISTING:a'])

      await rerender(inProvider(<Heart id="b" />))
      expect(stateOf('b')).toBe('OFF IDLE')
      await act(async () => answer('a').refuse())

      expect(idsInCache()).toEqual([])
      expect(stateOf('b')).toBe('OFF IDLE')
      expect(useToastStore.getState().current).toMatchObject({ kind: 'error' })
    })

    it('keeps a tap made before the favourites were read until they arrive', async () => {
      const reads: ((ids: string[]) => void)[] = []
      ;(favoritesApi.ids as jest.Mock).mockImplementation(
        () => new Promise((resolve) => reads.push((data) => resolve({ data })))
      )
      const answer = heldTaps()
      await render(inProvider(<Heart id="a" />))
      await tap('a')

      await act(async () => answer('a').accept())
      expect(stateOf('a')).toBe('ON BUSY')

      await act(async () => reads.at(-1)?.(['LISTING:a']))
      await waitFor(() => expect(stateOf('a')).toBe('ON IDLE'))
    })

    it('draws only the tapped card again', async () => {
      const answer = heldTaps()
      const other = jest.fn()
      queryClient.setQueryData<Set<string>>(FAVORITE_IDS_QUERY_KEY, new Set())
      await render(inProvider(<><Heart id="a" /><Heart id="b" onRender={other} /></>))
      other.mockClear()

      await tap('a')
      await act(async () => answer('a').accept())
      await waitFor(() => expect(stateOf('a')).toBe('ON IDLE'))

      expect(other).not.toHaveBeenCalled()
    })
  })
})
