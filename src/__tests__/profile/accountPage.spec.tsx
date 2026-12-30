import React from 'react'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import ProfileScreen from '../../../app/(tabs)/profile'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import { authApi } from '../../api/auth'
import { usersApi } from '../../api/users'
import { favoritesApi } from '../../api/favorites'
import { reviewsApi } from '../../api/reviews'
import { openSupportMail } from '../../utils/openSupportMail'
import {
  clearAllProfileCounts,
  getProfileCountsStorageKey,
  writeProfileCounts,
} from '../../utils/profileCountsStorage'

let mockOperators: { data: { id: string }[] | undefined; isLoading: boolean } = { data: [], isLoading: false }
const mockLogout = jest.fn()

jest.mock('expo-router', () =>
  require('../helpers/mockExpoRouter').createExpoRouterMock({
    useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
  }),
)
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }))
jest.mock('../../api/auth', () => ({ authApi: { me: jest.fn() } }))
jest.mock('../../api/users', () => ({ usersApi: { getListingCounts: jest.fn() } }))
jest.mock('../../api/favorites', () => ({ favoritesApi: { count: jest.fn() } }))
jest.mock('../../api/reviews', () => ({ reviewsApi: { getSummary: jest.fn() } }))
jest.mock('../../hooks/useEquipment', () => ({ useMyOperators: () => mockOperators }))
jest.mock('../../hooks/useProfile', () => ({ useUnreadNotificationsCount: () => 3 }))
jest.mock('../../components/profile/DeletionScheduledBanner', () => ({ DeletionScheduledBanner: () => null }))
jest.mock('../../utils/openSupportMail', () => ({ openSupportMail: jest.fn() }))
jest.mock('../../store/toastStore', () => ({ toastService: { show: jest.fn(), confirm: jest.fn() } }))

const never = () => new Promise<never>(() => {})

function answerCounts(listings: number, favorites: number) {
  ;(usersApi.getListingCounts as jest.Mock).mockResolvedValue({ data: { total: listings } })
  ;(favoritesApi.count as jest.Mock).mockResolvedValue({ data: { meta: { total: favorites } } })
}

function signIn(id: string) {
  useAuthStore.setState({
    user: { id, username: 'mahmoud', displayName: 'محمود' } as never,
    isLoggedIn: true,
    isGuest: false,
    logout: mockLogout,
  })
}

let client: QueryClient
const page = () => (
  <QueryClientProvider client={client}>
    <ProfileScreen />
  </QueryClientProvider>
)
const rowValue = (row: string, value: string) => within(screen.getByTestId(row)).queryByText(value)

describe('The account page', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
    client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
    mockOperators = { data: [], isLoading: false }
    signIn('user-A')
    ;(authApi.me as jest.Mock).mockImplementation(never)
    ;(reviewsApi.getSummary as jest.Mock).mockResolvedValue({ data: { averageRating: 4.5, reviewCount: 12 } })
    answerCounts(7, 21)
  })

  afterEach(() => client.clear())

  it('shows the two totals and the rating, and asks only for numbers', async () => {
    await render(page())

    await waitFor(() => expect(rowValue('account-row-listings', '7')).toBeTruthy())
    expect(rowValue('account-row-favorites', '21')).toBeTruthy()
    expect(screen.getByTestId('profile-stat-reviews').props.accessibilityLabel).toBe('12 تقييم 4.5')
    expect(screen.getByText('\u2066@mahmoud\u2069')).toBeTruthy()
    expect(screen.getByLabelText('الإشعارات، 3 غير مقروءة')).toBeTruthy()
    expect(usersApi.getListingCounts).toHaveBeenCalledTimes(1)
    expect(favoritesApi.count).toHaveBeenCalledTimes(1)
  })

  it('says there are no ratings yet, not a zero rating', async () => {
    ;(reviewsApi.getSummary as jest.Mock).mockResolvedValue({ data: { averageRating: 0, reviewCount: 0 } })
    await render(page())
    await waitFor(() => expect(reviewsApi.getSummary).toHaveBeenCalledWith('user-A'))
    expect(screen.getByTestId('profile-stat-reviews').props.accessibilityLabel).toBe('لا توجد تقييمات —')
  })

  it('shows a dash before the answer, then the kept numbers, and never those of another account', async () => {
    ;(usersApi.getListingCounts as jest.Mock).mockImplementation(never)
    ;(favoritesApi.count as jest.Mock).mockImplementation(never)
    await writeProfileCounts('user-A', { listingsCount: 7, favoritesCount: 12 })
    await render(page())

    await waitFor(() => expect(rowValue('account-row-listings', '7')).toBeTruthy())
    expect(rowValue('account-row-favorites', '12')).toBeTruthy()

    signIn('user-B')
    await waitFor(() => expect(rowValue('account-row-listings', '—')).toBeTruthy())
    expect(rowValue('account-row-favorites', '—')).toBeTruthy()

    await clearAllProfileCounts()
    expect(await AsyncStorage.getItem(getProfileCountsStorageKey('user-A'))).toBeNull()
  })

  it('keeps the numbers the server gave for the next visit', async () => {
    await render(page())
    await waitFor(async () => {
      expect(await AsyncStorage.getItem(getProfileCountsStorageKey('user-A'))).toBe(
        JSON.stringify({ listingsCount: 7, favoritesCount: 21 }),
      )
    })
  })

  it.each([
    ['account-row-listings', '/profile/my-listings'],
    ['account-row-favorites', '/profile/favorites'],
    ['account-row-reviews', '/reviews/user-A?type=USER'],
    ['account-row-settings', '/profile/settings'],
    ['account-row-register-operator', '/equipment/operators/add'],
    ['profile-stat-listings', '/profile/my-listings'],
    ['profile-stat-favorites', '/profile/favorites'],
    ['profile-stat-reviews', '/reviews/user-A?type=USER'],
    ['profile-notifications', '/profile/notifications'],
  ])('opens the right page from %s', async (testID, path) => {
    await render(page())
    await fireEvent.press(screen.getByTestId(testID))
    expect(router.push).toHaveBeenCalledWith(path)
  })

  it('waits for the operator card before offering either row', async () => {
    mockOperators = { data: undefined, isLoading: true }
    await render(page())
    expect(screen.getByTestId('list-row-skeleton')).toBeTruthy()
    expect(screen.queryByTestId('account-row-operator')).toBeNull()
    expect(screen.queryByTestId('account-row-register-operator')).toBeNull()
  })

  it('opens the card of someone already registered as an operator', async () => {
    mockOperators = { data: [{ id: 'op-99' }], isLoading: false }
    await render(page())
    await fireEvent.press(screen.getByTestId('account-row-operator'))
    expect(router.push).toHaveBeenCalledWith('/equipment/operators/op-99')
    expect(screen.queryByTestId('account-row-register-operator')).toBeNull()
  })

  it('opens a mail to support', async () => {
    await render(page())
    await fireEvent.press(screen.getByTestId('account-row-support'))
    expect(openSupportMail).toHaveBeenCalledTimes(1)
  })

  it('asks before signing out, then signs out and opens the sign-in page', async () => {
    await render(page())
    await fireEvent.press(screen.getByTestId('account-logout'))
    expect(mockLogout).not.toHaveBeenCalled()

    const [{ onConfirm }] = (toastService.confirm as jest.Mock).mock.calls[0]
    await onConfirm()
    expect(mockLogout).toHaveBeenCalledTimes(1)
    expect(router.replace).toHaveBeenCalledWith('/(auth)/login')
  })

  it('warns when a total cannot be read, and reads again on request', async () => {
    ;(usersApi.getListingCounts as jest.Mock).mockRejectedValueOnce(new Error('offline'))
    ;(authApi.me as jest.Mock).mockResolvedValue({ data: {} })
    await render(page())

    await waitFor(() => expect(screen.getByTestId('profile-stale-banner')).toBeTruthy())
    await fireEvent.press(screen.getByTestId('stale-data-retry-button'))
    await waitFor(() => expect(screen.queryByTestId('profile-stale-banner')).toBeNull())
    expect(rowValue('account-row-listings', '7')).toBeTruthy()
  })
})
