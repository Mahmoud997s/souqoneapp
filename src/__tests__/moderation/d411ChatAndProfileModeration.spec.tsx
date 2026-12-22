import React from 'react'
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ChatRoom } from '../../types/listing.types'
import { BLOCK_CONFIRM_MESSAGE_AR, USER_BLOCKED_MESSAGE_AR } from '../../utils/moderationErrors'

jest.setTimeout(25000)

const mockRouterPush = jest.fn()
const mockRouterBack = jest.fn()
const mockShowActionSheet = jest.fn()
const mockConfirm = jest.fn()
const mockToastShow = jest.fn()
const mockBlockUser = jest.fn()
const mockUnblockUser = jest.fn()
const mockCreateReport = jest.fn()
const mockCreateRoom = jest.fn()
const mockGetContact = jest.fn()

let mockChatLogicState = {
  messages: [
    { id: 'msg-own-1', senderId: 'user-me', content: 'مرحبا', createdAt: '2026-12-01T10:00:00.000Z', type: 'TEXT' as const },
    { id: 'msg-other-1', senderId: 'user-other', content: 'رسالة من الآخر', createdAt: '2026-12-01T10:01:00.000Z', type: 'TEXT' as const },
  ],
  isLoading: false,
  isError: false,
  error: null,
  isRefetchError: false,
  isRefetching: false,
  refetch: jest.fn(() => Promise.resolve()),
  otherUser: { id: 'user-other', name: 'سالم' },
  isOtherUserTyping: false,
  isOtherUserOnline: false,
  blockedByMe: false,
  contactUnavailable: false,
  msgText: '',
  handleTextChange: jest.fn(),
  handleSend: jest.fn(),
  handleCancelUpload: jest.fn(),
  handleRetry: jest.fn(),
  handleRemoveFailedMessage: jest.fn(),
  handleDeleteMessage: jest.fn(),
  handleReact: jest.fn(),
  activeReactMsgId: null,
  setActiveReactMsgId: jest.fn(),
  scrollRef: { current: null },
  user: { id: 'user-me' },
  replyingToMessage: null,
  setReplyingToMessage: jest.fn(),
  fetchNextPage: jest.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
}

let mockAuthUser: { id: string } | null = { id: 'user-me' }

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
  },
  useRouter: () => ({
    push: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
  }),
  useLocalSearchParams: () => ({ id: 'room-1', userId: 'seller-1', otherUserName: 'سالم' }),
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: (props: { name: string }) => React.createElement(Text, null, props.name),
  }
})

jest.mock('expo-image', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    Image: (props: Record<string, unknown>) => React.createElement(View, props),
  }
})

jest.mock('expo-linear-gradient', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    LinearGradient: (props: Record<string, unknown>) => React.createElement(View, props),
  }
})

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}))

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(() => Promise.resolve()),
}))

jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ play: jest.fn(), pause: jest.fn(), replace: jest.fn() }),
  useAudioPlayerStatus: () => ({ playing: false, currentTime: 0, duration: 0 }),
}))

jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react')
  const { View } = require('react-native')
  const BottomSheetModal = React.forwardRef((props: { children?: React.ReactNode }, ref: React.Ref<unknown>) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }))
    return React.createElement(View, null, props.children)
  })
  return {
    BottomSheetModal,
    BottomSheetModalProvider: ({ children }: { children: React.ReactNode }) => children,
    BottomSheetBackdrop: View,
    BottomSheetView: View,
  }
})

jest.mock('../../hooks/useChatRoomLogic', () => ({
  useChatRoomLogic: () => mockChatLogicState,
}))

jest.mock('../../api/moderation', () => ({
  moderationApi: {
    blockUser: (...args: unknown[]) => mockBlockUser(...args),
    unblockUser: (...args: unknown[]) => mockUnblockUser(...args),
    createReport: (...args: unknown[]) => mockCreateReport(...args),
    getBlockedUsers: jest.fn(),
  },
}))

jest.mock('../../api/chat', () => ({
  chatApi: {
    createRoom: (...args: unknown[]) => mockCreateRoom(...args),
  },
}))

jest.mock('../../api/contact', () => ({
  contactApi: {
    getContact: (...args: unknown[]) => mockGetContact(...args),
  },
}))

jest.mock('../../store/toastStore', () => ({
  toastService: {
    show: (...args: unknown[]) => mockToastShow(...args),
    confirm: (...args: unknown[]) => mockConfirm(...args),
    showActionSheet: (...args: unknown[]) => mockShowActionSheet(...args),
  },
}))

jest.mock('../../store/authStore', () => ({
  useAuthStore: (select = (state: unknown) => state) =>
    select({ user: mockAuthUser, isLoggedIn: Boolean(mockAuthUser), isLoading: false }),
}))

jest.mock('../../hooks/useProfile', () => ({
  usePublicProfile: () => ({
    data: {
      id: 'seller-1',
      displayName: 'بائع السوق',
      username: 'seller',
      createdAt: '2024-01-01',
      isVerified: false,
      _count: { listings: 1, busListings: 0, equipmentListings: 0, spareParts: 0, carServices: 0, driverJobs: 0 },
      totalListings: 1,
    },
    isLoading: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
  }),
}))

jest.mock('../../hooks/listing-detail/useSellerReviewSummary', () => ({
  useSellerReviewSummary: () => ({ averageRating: null, reviewCount: 0, isLoading: false, isError: false, refetch: jest.fn() }),
}))

const mockEmptyQuery = { data: { pages: [] }, isLoading: false, isError: false, isFetching: false, isFetchingNextPage: false, hasNextPage: false, fetchNextPage: jest.fn(), refetch: jest.fn() }
jest.mock('../../hooks/public-profile/usePublicProfileCars', () => ({ usePublicProfileCars: () => mockEmptyQuery }))
jest.mock('../../hooks/public-profile/usePublicProfileBuses', () => ({ usePublicProfileBuses: () => mockEmptyQuery }))
jest.mock('../../hooks/public-profile/usePublicProfileEquipment', () => ({ usePublicProfileEquipment: () => mockEmptyQuery }))
jest.mock('../../hooks/public-profile/usePublicProfileParts', () => ({ usePublicProfileParts: () => mockEmptyQuery }))
jest.mock('../../hooks/public-profile/usePublicProfileServices', () => ({ usePublicProfileServices: () => mockEmptyQuery }))
jest.mock('../../components/ui/SkeletonCard', () => ({ SkeletonCard: () => null }))
jest.mock('../../components/ui/VerifiedBadge', () => ({ VerifiedBadge: () => null }))
jest.mock('../../components/cars/CarCard', () => ({ CarCard: () => null }))
jest.mock('../../components/ui/popoverPlacement', () => ({
  measureViewAnchor: (
    _node: unknown,
    _e: unknown,
    align: 'start' | 'end' | 'center',
    cb: (anchor: { x: number; y: number; width: number; height: number; align: 'start' | 'end' | 'center' }) => void
  ) => cb({ x: 100, y: 100, width: 100, height: 40, align }),
}))

import ChatRoomScreen from '../../../app/chat/[id]'
import PublicProfileScreen from '../../../app/profile/[userId]'
import { useListingContact } from '../../hooks/listing-detail/useListingContact'
import { Text, TouchableOpacity, View } from 'react-native'

function ContactHarness() {
  const contact = useListingContact('LISTING', 'car-1', '/cars/car-1', 'كامري')
  return (
    <View>
      <TouchableOpacity testID="harness-call" onPress={() => { void contact.call() }} />
      <TouchableOpacity testID="harness-chat" onPress={() => { void contact.chat() }} />
      {contact.error ? <Text testID="harness-error">{contact.error}</Text> : null}
    </View>
  )
}

const createClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } })

function renderInApp(ui: React.ReactElement, client = createClient()) {
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe('D-411 Chat Room, Public Profile & Contact Moderation Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockAuthUser = { id: 'user-me' }
    mockChatLogicState = {
      ...mockChatLogicState,
      blockedByMe: false,
      contactUnavailable: false,
      refetch: jest.fn(() => Promise.resolve()),
    }
  })

  afterEach(async () => {
    await cleanup()
  })

  it('1. PublicProfileScreen hides overflow menu on own profile, and blocks with confirmation + router.back on seller profile', async () => {
    mockAuthUser = { id: 'seller-1' }
    const ownView = await renderInApp(<PublicProfileScreen />)
    expect(ownView.queryByTestId('public-profile-more-btn')).toBeNull()
    await cleanup()

    mockAuthUser = { id: 'user-me' }
    mockBlockUser.mockResolvedValueOnce({ data: { blocked: true, alreadyBlocked: false } })
    const sellerView = await renderInApp(<PublicProfileScreen />)
    await fireEvent.press(sellerView.getByTestId('public-profile-more-btn'))

    expect(mockShowActionSheet).toHaveBeenCalledTimes(1)
    const options = mockShowActionSheet.mock.calls[0][0].options as Array<{ text: string; onPress?: () => void }>
    const reportOpt = options.find((o) => o.text === 'الإبلاغ عن المستخدم')
    const blockOpt = options.find((o) => o.text === 'حظر المستخدم')
    expect(reportOpt).toBeDefined()
    expect(blockOpt).toBeDefined()

    blockOpt?.onPress?.()
    expect(mockConfirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'حظر هذا المستخدم؟',
        message: BLOCK_CONFIRM_MESSAGE_AR,
      })
    )
    const confirmCb = mockConfirm.mock.calls[0][0].onConfirm as () => Promise<void>
    await act(async () => {
      await confirmCb()
    })

    expect(mockBlockUser).toHaveBeenCalledWith('seller-1')
    expect(mockRouterBack).toHaveBeenCalledTimes(1)
  })

  it('2. ChatRoomScreen replaces ChatInput with ChatBlockedBanner when contactUnavailable is true (blockedByMe true vs false)', async () => {
    const qc = createClient()
    const room: ChatRoom = {
      id: 'room-1',
      entityType: 'LISTING',
      entityId: 'car-1',
      participants: [
        { id: 'user-me', username: 'me' },
        { id: 'user-other', username: 'other' },
      ],
      unreadCount: 0,
      updatedAt: '2026-12-01T10:00:00.000Z',
      blockedByMe: true,
      contactUnavailable: true,
    }
    qc.setQueryData(['chat-rooms'], [room])
    mockChatLogicState = { ...mockChatLogicState, blockedByMe: true, contactUnavailable: true }

    const view1 = await renderInApp(<ChatRoomScreen />, qc)
    expect(view1.getByTestId('chat-blocked-banner')).toBeTruthy()
    expect(view1.getByText('قمت بحظر هذا المستخدم')).toBeTruthy()
    expect(view1.getByTestId('chat-unblock-btn')).toBeTruthy()
    expect(view1.queryByTestId('chat_input_field')).toBeNull()
    await cleanup()

    qc.setQueryData(['chat-rooms'], [{ ...room, blockedByMe: false, contactUnavailable: true }])
    mockChatLogicState = { ...mockChatLogicState, blockedByMe: false, contactUnavailable: true }
    const view2 = await renderInApp(<ChatRoomScreen />, qc)
    expect(view2.getByTestId('chat-blocked-banner')).toBeTruthy()
    expect(view2.getByText('لا يمكنك مراسلة هذا المستخدم')).toBeTruthy()
    expect(view2.queryByTestId('chat-unblock-btn')).toBeNull()
    expect(view2.queryByTestId('chat_input_field')).toBeNull()
  })

  it('3. ChatRoomScreen long-press adds report option ONLY on other user messages and exposes header moderation menu', async () => {
    const view = await renderInApp(<ChatRoomScreen />)

    const bubbles = view.getAllByTestId('chat_message_bubble')
    expect(bubbles.length).toBe(2)

    const ownBubble = bubbles.find((b) => within(b).queryByText('مرحبا') !== null)
    const otherBubble = bubbles.find((b) => within(b).queryByText('رسالة من الآخر') !== null)
    expect(ownBubble).toBeDefined()
    expect(otherBubble).toBeDefined()

    // Own message: must NOT have 'إبلاغ عن الرسالة'
    await fireEvent(ownBubble!, 'longPress', { nativeEvent: { pageX: 100, pageY: 100 } })
    const ownOptions = mockShowActionSheet.mock.calls[0][0].options as Array<{ text: string }>
    expect(ownOptions.some((o) => o.text === 'إبلاغ عن الرسالة')).toBe(false)
    expect(ownOptions.some((o) => o.text === 'حذف الرسالة')).toBe(true)
    expect(ownOptions.some((o) => o.text === 'إضافة تفاعل')).toBe(true)

    // Other user message: MUST have 'إبلاغ عن الرسالة' alongside reactions and NEVER delete
    await fireEvent(otherBubble!, 'longPress', { nativeEvent: { pageX: 100, pageY: 200 } })
    const otherOptions = mockShowActionSheet.mock.calls[1][0].options as Array<{ text: string }>
    expect(otherOptions.some((o) => o.text === 'إبلاغ عن الرسالة')).toBe(true)
    expect(otherOptions.some((o) => o.text === 'حذف الرسالة')).toBe(false)
    expect(otherOptions.some((o) => o.text === 'إضافة تفاعل')).toBe(true)

    // Header overflow button opens moderation menu
    await fireEvent.press(view.getByTestId('chat-room-moderation-menu-btn'))
    const headerOptions = mockShowActionSheet.mock.calls[2][0].options as Array<{ text: string }>
    expect(headerOptions.some((o) => o.text === 'الإبلاغ عن المستخدم')).toBe(true)
    expect(headerOptions.some((o) => o.text === 'حظر هذا المستخدم')).toBe(true)
  })

  it('3b. unblocking from the chat waits for the messages the unblock already asked for', async () => {
    mockUnblockUser.mockResolvedValueOnce({ data: { unblocked: true } })
    const refetch = jest.fn(() => Promise.resolve())
    mockChatLogicState = { ...mockChatLogicState, blockedByMe: true, contactUnavailable: true, refetch }
    const view = await renderInApp(<ChatRoomScreen />)

    await fireEvent.press(view.getByTestId('chat-unblock-btn'))

    await waitFor(() => expect(mockToastShow).toHaveBeenCalledWith({ kind: 'success', title: 'تم إلغاء الحظر بنجاح' }))
    expect(mockUnblockUser).toHaveBeenCalledTimes(1)
    expect(refetch).toHaveBeenCalledWith({ cancelRefetch: false })
  })

  it('4. useListingContact surfaces clean Arabic message on 403 USER_BLOCKED for contact reveal and chat creation', async () => {
    mockGetContact.mockRejectedValueOnce({
      response: { status: 403, data: { code: 'USER_BLOCKED', message: 'Forbidden raw' } },
    })
    mockCreateRoom.mockRejectedValueOnce({
      response: { status: 403, data: { code: 'USER_BLOCKED', message: 'Forbidden raw' } },
    })

    const view = await render(<ContactHarness />)
    await fireEvent.press(view.getByTestId('harness-call'))

    await waitFor(() => {
      expect(view.getByTestId('harness-error').props.children).toBe(USER_BLOCKED_MESSAGE_AR)
    })
    expect(mockToastShow).toHaveBeenCalledWith({
      kind: 'error',
      title: USER_BLOCKED_MESSAGE_AR,
    })

    mockToastShow.mockClear()
    await fireEvent.press(view.getByTestId('harness-chat'))

    await waitFor(() => {
      expect(mockToastShow).toHaveBeenCalledWith({
        kind: 'error',
        title: USER_BLOCKED_MESSAGE_AR,
      })
    })
  })
})
