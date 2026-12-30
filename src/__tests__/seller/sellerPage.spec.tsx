import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { router } from 'expo-router'
import { SellerPage } from '../../features/seller/pages/SellerPage'
import { usePublicProfile } from '../../hooks/useProfile'
import { usePublicProfileBuses } from '../../hooks/public-profile/usePublicProfileBuses'
import { usePublicProfileCars } from '../../hooks/public-profile/usePublicProfileCars'
import { toastService } from '../../store/toastStore'
import { mapListingToCard } from '../../utils/mappers'
import { reachEnd } from '../../features/browse/__tests__/browseList'

jest.mock('@shopify/flash-list', () => jest.requireActual('../../features/browse/__tests__/browseList').flashListOfViews())
jest.mock('expo-router', () => {
  const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn() }
  return { router, useRouter: () => router }
})
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(async () => ({ data: [] })) } }))
jest.mock('../../api/chat', () => ({ chatApi: { createRoom: jest.fn() } }))
jest.mock('../../api/moderation', () => ({ moderationApi: {} }))
jest.mock('../../components/moderation', () => ({ ReportSheet: () => null }))
jest.mock('../../hooks/useProfile', () => ({ usePublicProfile: jest.fn() }))
jest.mock('../../hooks/public-profile/usePublicProfileCars', () => ({ usePublicProfileCars: jest.fn() }))
jest.mock('../../hooks/public-profile/usePublicProfileBuses', () => ({ usePublicProfileBuses: jest.fn() }))
jest.mock('../../hooks/public-profile/usePublicProfileEquipment', () => ({ usePublicProfileEquipment: () => ({ data: { pages: [] } }) }))
jest.mock('../../hooks/public-profile/usePublicProfileParts', () => ({ usePublicProfileParts: () => ({ data: { pages: [] } }) }))
jest.mock('../../hooks/public-profile/usePublicProfileServices', () => ({ usePublicProfileServices: () => ({ data: { pages: [] } }) }))
const mockAuth = { user: { id: 'visitor-1' }, isLoading: false }
jest.mock('../../store/authStore', () => ({
  useAuthStore: (select: (state: typeof mockAuth) => unknown) => select(mockAuth),
}))

const car = mapListingToCard({ id: 'car-1', title: 'تويوتا كامري', user: { id: 'seller-1', displayName: 'متجر النور' } })

const query = (more: Record<string, unknown> = {}) => ({
  data: { pages: [{ data: [] }] },
  isLoading: false,
  isError: false,
  isRefetching: false,
  isFetchingNextPage: false,
  isFetchNextPageError: false,
  hasNextPage: false,
  fetchNextPage: jest.fn(),
  refetch: jest.fn(),
  ...more,
})

const profile = (more: Record<string, unknown> = {}) => ({
  id: 'seller-1',
  username: 'seller',
  displayName: 'بائع السوق',
  createdAt: '2024-01-01',
  governorateRef: { nameAr: 'مسقط' },
  _count: { listings: 1, busListings: 0, equipmentListings: 0, operatorListings: 0, spareParts: 0, carServices: 0, driverJobs: 0 },
  ...more,
})

function open(data: unknown = profile(), cars = query()) {
  jest.mocked(usePublicProfile).mockReturnValue({ data, isLoading: false, isError: false, error: null, refetch: jest.fn() } as never)
  jest.mocked(usePublicProfileCars).mockReturnValue(cars as never)
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { gcTime: 0 } } })}>
      <SellerPage userId="seller-1" autoChat={false} />
    </QueryClientProvider>,
  )
}

describe('seller page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(usePublicProfileBuses).mockReturnValue(query() as never)
  })

  it('shows every section with its count, zero included, and reads the one that is picked', async () => {
    await open()
    expect(screen.getByRole('button', { name: 'سيارات، 1' }).props.accessibilityState.selected).toBe(true)
    expect(screen.getByRole('button', { name: 'خدمات، 0' })).toBeTruthy()
    expect(usePublicProfileBuses).toHaveBeenLastCalledWith('seller-1', false)

    await fireEvent.press(screen.getByTestId('public-profile-sections-bus'))

    expect(usePublicProfileBuses).toHaveBeenLastCalledWith('seller-1', true)
    expect(screen.getByText('لا توجد باصات حالياً')).toBeTruthy()
  })

  it('shows the ads without the seller, who is at the top of the page', async () => {
    await open(profile(), query({ data: { pages: [{ data: [car] }] } }))
    expect(screen.getByText('تويوتا كامري', { includeHiddenElements: true })).toBeTruthy()
    expect(screen.queryByText('متجر النور', { includeHiddenElements: true })).toBeNull()
  })

  it.each([
    [false, 1],
    [true, 0],
  ])('asks for the next page at the end of the list, unless one is on its way (%s)', async (isFetchingNextPage, asked) => {
    const fetchNextPage = jest.fn()
    await open(profile(), query({ data: { pages: [{ data: [car] }] }, hasNextPage: true, isFetchingNextPage, fetchNextPage }))

    await reachEnd()

    expect(fetchNextPage).toHaveBeenCalledTimes(asked)
  })

  it('counts an operator card and offers it and the chat to a visitor', async () => {
    await open(
      profile({
        operatorListingId: 'op-1',
        phone: '91234567',
        _count: { listings: 0, busListings: 0, equipmentListings: 0, operatorListings: 1, spareParts: 0, carServices: 0, driverJobs: 0 },
      }),
    )
    expect(screen.getByLabelText('إعلان نشط 1')).toBeTruthy()
    expect(screen.getByTestId('public-profile-chat-btn')).toBeTruthy()
    expect(screen.getByTestId('public-profile-call-btn')).toBeTruthy()
    expect(screen.queryByTestId('public-profile-whatsapp-btn')).toBeNull()

    await fireEvent.press(screen.getByTestId('public-profile-operator-row'))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/equipment/operators/[id]', params: { id: 'op-1' } })
  })

  it.each([
    [false, 'حظر المستخدم'],
    [true, 'إلغاء الحظر'],
  ])('offers what the server says is left to do (blocked: %s)', async (isBlockedByMe, offered) => {
    const sheet = jest.spyOn(toastService, 'showActionSheet').mockImplementation(() => undefined as never)
    await open(profile({ isBlockedByMe }))
    await fireEvent.press(screen.getByTestId('public-profile-more-btn'))
    expect(sheet.mock.calls[0]?.[0].options.map((option) => option.text)).toEqual(['الإبلاغ عن المستخدم', offered])
    sheet.mockRestore()
  })

  it('keeps the loaded ads and offers the failed page again', async () => {
    const fetchNextPage = jest.fn()
    const refetch = jest.fn()
    await open(
      profile(),
      query({ data: { pages: [{ data: [car] }] }, isError: true, isFetchNextPageError: true, fetchNextPage, refetch }),
    )
    expect(screen.getByText('تويوتا كامري', { includeHiddenElements: true })).toBeTruthy()

    await fireEvent.press(screen.getByTestId('public-profile-more-failed-retry'))

    expect(fetchNextPage).toHaveBeenCalledTimes(1)
    expect(refetch).not.toHaveBeenCalled()
  })
})
