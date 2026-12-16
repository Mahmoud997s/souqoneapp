import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ListingBanner } from '../../components/chat/ListingBanner'
import { axiosOk, makeAuthUser } from '../helpers/typedFixtures'
import { useChatRoomLogic } from '../../hooks/useChatRoomLogic'
import { useAuthStore } from '../../store/authStore'
import { chatApi } from '../../api/chat'

const mockPush = jest.fn()
const mockReplace = jest.fn()

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: jest.fn(),
  },
  useRouter: () => ({
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: jest.fn(),
  }),
  useLocalSearchParams: () => ({ id: 'room-1' }),
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

jest.mock('expo-image', () => ({
  Image: 'Image',
}))

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'Light' },
}))

jest.mock('../../hooks/useChat', () => ({
  useChatMessagesInfinite: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
    isRefetchError: false,
    isRefetching: false,
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  }),
}))

jest.mock('../../services/ChatSyncService', () => ({
  ChatSyncService: {
    joinRoom: jest.fn(),
    leaveRoom: jest.fn(),
  },
}))

jest.mock('../../services/socket', () => ({
  getSocket: () => null,
  socketService: { connect: jest.fn(), listen: jest.fn(), off: jest.fn() },
}))

describe('D-515 G1 Chat room fixes (N2, N12)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ user: makeAuthUser({ id: 'me-1' }), isLoggedIn: true, isGuest: false })
  })

  it('N12a: renders slim 84pt sale listing card without old عرض button', async () => {
    const onPress = jest.fn()
    const onClose = jest.fn()

    const sale = await render(
      <ListingBanner
        listing={{
          id: 'c1',
          title: 'لكزس LX570',
          price: 18500,
          dealType: 'SALE',
          year: 2022,
          governorate: 'مسقط',
        }}
        entityType="LISTING"
        onPress={onPress}
        onClose={onClose}
      />
    )
    const cardStyle = StyleSheet.flatten(sale.getByTestId('chat-slim-listing-card').props.style)
    expect(cardStyle.minHeight).toBe(84)
    expect(sale.getByText('18,500 ر.ع')).toBeTruthy()
    expect(sale.getByText('للبيع')).toBeTruthy()
    expect(sale.getByText('2022 · مسقط')).toBeTruthy()
    expect(sale.queryByText('عرض')).toBeNull()
    expect(sale.getByTestId('listing-banner-fallback')).toBeTruthy()

    const closeBtn = sale.getByTestId('chat-listing-close-btn')
    const closeStyle = StyleSheet.flatten(closeBtn.props.style)
    expect(closeStyle.width + closeBtn.props.hitSlop.left + closeBtn.props.hitSlop.right).toBeGreaterThanOrEqual(44)
    expect(closeStyle.height + closeBtn.props.hitSlop.top + closeBtn.props.hitSlop.bottom).toBeGreaterThanOrEqual(44)

    fireEvent.press(sale.getByTestId('chat-slim-listing-card'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('N12b: renders rental unit / يوم and condition meta', async () => {
    const rental = await render(
      <ListingBanner
        listing={{
          id: 'b1',
          title: 'حافلة سياحية',
          price: 45,
          dealType: 'RENTAL',
          condition: 'NEW',
          governorate: 'صلالة',
        }}
        entityType="BUS_LISTING"
        onPress={jest.fn()}
      />
    )
    expect(rental.getByText('45 ر.ع / يوم')).toBeTruthy()
    expect(rental.getByText('للإيجار')).toBeTruthy()
    expect(rental.getByText('جديد · صلالة')).toBeTruthy()
  })

  it('N12c: renders no-price and sold greyed state', async () => {
    const sold = await render(
      <ListingBanner
        listing={{
          id: 'c2',
          title: 'تويوتا كامري',
          status: 'SOLD',
        }}
        entityType="LISTING"
        onPress={jest.fn()}
      />
    )
    expect(sold.getByText('تواصل للسعر')).toBeTruthy()
    expect(sold.getByText('تم البيع')).toBeTruthy()
    expect(StyleSheet.flatten(sold.getByTestId('chat-slim-listing-card').props.style).opacity).toBeLessThan(1)
  })

  it('N2: param otherUserName does not block hydrating otherUser.avatar from cached chat-rooms', async () => {
    const qc = new QueryClient()
    qc.setQueryData(
      ['chat-rooms'],
      [
        {
          id: 'room-1',
          entityType: 'LISTING',
          entityId: 'car-1',
          participants: [
            { id: 'me-1', displayName: 'أنا' },
            { id: 'seller-2', displayName: 'البائع أحمد', avatarUrl: 'https://cdn.example.com/seller.jpg' },
          ],
          unreadCount: 1,
          updatedAt: '2026-12-09T00:00:00Z',
        },
      ]
    )

    let capturedOtherUser: { id?: string; name: string; avatar?: string } | null = null
    function Harness() {
      const logic = useChatRoomLogic('room-1', undefined, 'البائع أحمد', undefined)
      capturedOtherUser = logic.otherUser
      return null
    }

    await render(
      <QueryClientProvider client={qc}>
        <Harness />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(capturedOtherUser?.avatar).toBe('https://cdn.example.com/seller.jpg')
      expect(capturedOtherUser?.id).toBe('seller-2')
    })
  })

  it('N11: chat list defaults scrollEnabled to true until FlashList measures short content', () => {
    const fs = require('fs')
    const path = require('path')
    const chatSrc = fs.readFileSync(path.resolve(__dirname, '../../../app/chat/[id].tsx'), 'utf8')
    expect(chatSrc).toContain('scrollEnabled={!isMeasuredShortThread}')
    expect(chatSrc).toContain('useState(false)')
  })

  it('D-518 Item 5: useChatRooms preserves listing.status and listing fields from chatApi.getRooms', async () => {
    const { useChatRooms } = jest.requireActual('../../hooks/useChat') as typeof import('../../hooks/useChat')
    const getRoomsSpy = jest.spyOn(chatApi, 'getRooms').mockResolvedValueOnce(
      axiosOk(
        JSON.parse(
          JSON.stringify({
            items: [
              {
                id: 'room-sold',
                entityType: 'LISTING',
                entityId: 'car-sold-1',
                listing: {
                  id: 'car-sold-1',
                  title: 'تويوتا لاندكروزر',
                  price: 22000,
                  status: 'SOLD',
                },
                participants: [
                  { id: 'me-1', displayName: 'أنا' },
                  { id: 'seller-2', displayName: 'البائع' },
                ],
                unreadCount: 0,
                updatedAt: '2026-12-09T00:00:00Z',
              },
            ],
          })
        )
      )
    )

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    let roomsData: Array<{ id: string; listing?: { status?: string; title?: string } }> | undefined

    function RoomsHarness() {
      const { data } = useChatRooms()
      roomsData = data
      return null
    }

    await render(
      <QueryClientProvider client={qc}>
        <RoomsHarness />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(roomsData).toHaveLength(1)
      expect(roomsData?.[0]?.listing?.status).toBe('SOLD')
      expect(roomsData?.[0]?.listing?.title).toBe('تويوتا لاندكروزر')
    })

    getRoomsSpy.mockRestore()
  })
})
