import React from 'react'
import { View } from 'react-native'
import { render, fireEvent, cleanup, within, act } from '@testing-library/react-native'
import { CustomTabBar } from '../../../app/(tabs)/_layout'
import { BottomBarTokens } from '../../constants/bottomBarTokens'

// Mock expo-router
const mockPush = jest.fn()
// The tab bar reads the smart home flag; these tests cover today's bar (flag off).
jest.mock('../../features/home/hooks/useHomeFeedConfig', () => ({
  useHomeFeedConfig: () => ({ enabled: false, isSettled: true, showNewHome: false }),
}))

jest.mock('expo-router', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    useRouter: () => ({
      push: mockPush,
    }),
    Tabs: Object.assign(
      (props: any) => React.createElement(View, props),
      {
        Screen: (props: any) => React.createElement(View, props),
      }
    ),
  }
})

// Mock authStore
let mockIsLoggedIn = true
jest.mock('../../store/authStore', () => ({
  useAuthStore: () => ({
    isLoggedIn: mockIsLoggedIn,
  }),
}))

// Mock useChatTabUnreadCount
let mockChatUnreadCount = 3
jest.mock('../../hooks/useChat', () => ({
  useChatTabUnreadCount: () => mockChatUnreadCount,
}))

// Mock NavVisibilityContext with mutable shared value
const mockNavHidden = { value: 0 }
jest.mock('../../context/NavVisibilityContext', () => ({
  useNavVisibility: () => ({
    navHidden: mockNavHidden,
  }),
  useOptionalNavVisibility: () => ({
    navHidden: mockNavHidden,
  }),
}))

// Mock useAppReducedMotion
jest.mock('../../utils/listing-detail/useAppReducedMotion', () => ({
  useAppReducedMotion: jest.fn(() => false),
}))

// Mock safe area insets
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 20, left: 0, right: 0 }),
}))

// Mock expo-blur
jest.mock('expo-blur', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    BlurView: (props: any) => React.createElement(View, props),
  }
})

// Mock expo-image
jest.mock('expo-image', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    Image: (props: any) => React.createElement(View, { testID: 'mock-expo-image', ...props }),
  }
})

// Mock vector icons
jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    Ionicons: (props: any) =>
      React.createElement(View, { testID: `icon-Ionicons-${props.name}`, ...props }),
  }
})

const routes = [
  { key: 'index-key', name: 'index' },
  { key: 'search-key', name: 'search' },
  { key: 'post-key', name: 'post' },
  { key: 'chat-key', name: 'chat' },
  { key: 'profile-key', name: 'profile' },
]

function makeProps(overrides?: {
  index?: number
  defaultPrevented?: boolean
  profileTabBarStyle?: any
}) {
  const index = overrides?.index ?? 0
  const state = {
    index,
    routes,
    routeNames: routes.map((r) => r.name),
    key: 'tabs-state',
    type: 'tab',
    stale: false,
    history: [],
  } as any

  const navigation = {
    emit: jest.fn(() => ({ defaultPrevented: overrides?.defaultPrevented ?? false })),
    navigate: jest.fn(),
  } as any

  const descriptors = {
    'index-key': { options: { title: 'الرئيسية' } },
    'search-key': { options: { title: 'البحث' } },
    'post-key': { options: { title: 'أضف' } },
    'chat-key': { options: { title: 'رسائل' } },
    'profile-key': {
      options: {
        title: 'حسابي',
        tabBarStyle: overrides?.profileTabBarStyle ?? (index === 4 ? { display: 'none' } : undefined),
      },
    },
  } as any

  const insets = { top: 0, bottom: 20, left: 0, right: 0 }

  return { state, navigation, descriptors, insets }
}

describe('CustomTabBar (Task D-168 Stage 3 Adoption)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockIsLoggedIn = true
    mockChatUnreadCount = 3
    mockNavHidden.value = 0
  })

  afterEach(() => {
    cleanup()
  })

  it('(a) tab press navigates as before', async () => {
    const props = makeProps({ index: 0 })
    const { getByText } = await render(<CustomTabBar {...props} />)

    // Press search tab
    const searchTab = getByText('البحث')
    fireEvent.press(searchTab)

    expect(props.navigation.emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'search-key',
      canPreventDefault: true,
    })
    expect(props.navigation.navigate).toHaveBeenCalledWith('search')
  })

  it('(b) logged-out press on chat/profile redirects to login and does not navigate', async () => {
    mockIsLoggedIn = false
    const props = makeProps({ index: 0 })
    const { getByText } = await render(<CustomTabBar {...props} />)

    // Press chat tab while logged out
    const chatTab = getByText('رسائل')
    fireEvent.press(chatTab)

    expect(mockPush).toHaveBeenCalledWith('/(auth)/login')
    expect(props.navigation.navigate).not.toHaveBeenCalled()
  })

  it('(c1) "+" in the expanded bar calls the post flow when logged in', async () => {
    mockNavHidden.value = 0
    mockIsLoggedIn = true
    const props = makeProps({ index: 0 })
    const { getByTestId } = await render(<CustomTabBar {...props} />)

    const postFab = getByTestId('tab-post-fab')
    fireEvent.press(postFab)
    expect(mockPush).toHaveBeenCalledWith('/(modals)/post-category')
  })

  it('(c2) "+" in the expanded bar redirects to login when logged out', async () => {
    mockNavHidden.value = 0
    mockIsLoggedIn = false
    const props = makeProps({ index: 0 })
    const { getByTestId } = await render(<CustomTabBar {...props} />)

    const postFab = getByTestId('tab-post-fab')
    fireEvent.press(postFab)
    expect(mockPush).toHaveBeenCalledWith('/(auth)/login?redirect=%2F(modals)%2Fpost-category')
  })

  it('(d) returns null when the focused route hides the tab bar (e.g. Profile tab)', async () => {
    const props = makeProps({
      index: 4,
      profileTabBarStyle: { display: 'none' },
    })
    const { toJSON, queryByTestId } = await render(<CustomTabBar {...props} />)

    expect(toJSON()).toBeNull()
    expect(queryByTestId('custom-tab-bar')).toBeNull()
  })

  it('(e) collapsed state shows only current tab icon, tap expands and does not navigate', async () => {
    mockNavHidden.value = 1
    // Focused tab = search (index: 1)
    const props = makeProps({ index: 1 })
    const { getByTestId } = await render(<CustomTabBar {...props} />)

    const collapsedBtn = getByTestId('bottom-bar-collapsed-button')
    expect(collapsedBtn).toBeTruthy()

    const collapsedScope = within(collapsedBtn)
    // Current tab icon is search
    expect(collapsedScope.getByTestId('icon-Ionicons-search')).toBeTruthy()
    // Non-active tab icons are NOT in collapsed button
    expect(collapsedScope.queryByTestId('icon-Ionicons-home')).toBeNull()
    expect(collapsedScope.queryByTestId('icon-Ionicons-chatbubble')).toBeNull()

    // Tapping collapsed button expands (resets navHidden to 0) and NEVER navigates or calls router.push
    fireEvent.press(collapsedBtn)
    expect(mockNavHidden.value).toBe(0)
    expect(props.navigation.navigate).not.toHaveBeenCalled()
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('(f) the old floating capsule no longer exists (no floatingFabWrap)', async () => {
    mockNavHidden.value = 1
    const props = makeProps({ index: 0 })
    const { queryByTestId } = await render(<CustomTabBar {...props} />)

    // No old floating capsule or floating fab element
    expect(queryByTestId('floating-fab-wrap')).toBeNull()
    expect(queryByTestId('floating-fab')).toBeNull()
  })

  it('(g1) badge on the chat tab is rendered with count in expanded bar when unread > 0, and hidden at 0', async () => {
    mockNavHidden.value = 0
    mockChatUnreadCount = 3
    const props = makeProps({ index: 0 })
    const { getByTestId, queryByTestId, rerender } = await render(<CustomTabBar {...props} />)

    const badge = getByTestId('chat-tab-badge')
    expect(badge).toBeTruthy()
    expect(within(badge).getByText('3')).toBeTruthy()

    mockChatUnreadCount = 0
    await rerender(<CustomTabBar {...props} />)
    expect(queryByTestId('chat-tab-badge')).toBeNull()
  })

  it('(g2) badge on the chat tab is rendered when chat tab is focused in collapsed circle when unread > 0', async () => {
    mockNavHidden.value = 1
    mockChatUnreadCount = 5
    const props = makeProps({ index: 3 })
    const { getByTestId } = await render(<CustomTabBar {...props} />)

    const collapsedBtn = getByTestId('bottom-bar-collapsed-button')
    expect(collapsedBtn).toBeTruthy()
    const collapsedScope = within(collapsedBtn)
    const collapsedBadge = collapsedScope.getByTestId('collapsed-chat-badge')
    expect(collapsedBadge).toBeTruthy()
    expect(within(collapsedBadge).getByText('5')).toBeTruthy()
    expect(collapsedScope.getByTestId('icon-Ionicons-chatbubble')).toBeTruthy()
  })

  it('Tooth b & d (D-196): main tab bar renders restored vector add button, pressing it triggers post handler and never navigation.navigate, no 3D image', async () => {
    mockNavHidden.value = 0
    mockIsLoggedIn = true
    const props = makeProps({ index: 0 })
    const { getByTestId, queryByTestId } = await render(<CustomTabBar {...props} />)

    const postFab = getByTestId('tab-post-fab')
    expect(postFab).toBeTruthy()
    expect(postFab.props.accessibilityLabel).toBe('إضافة إعلان')

    // No 3D image rendered
    expect(queryByTestId('tab-post-fab-image')).toBeNull()

    // Vector add icon is present
    expect(getByTestId('icon-Ionicons-add')).toBeTruthy()

    await act(async () => {
      fireEvent.press(postFab)
    })
    expect(mockPush).toHaveBeenCalledWith('/(modals)/post-category')
    expect(props.navigation.navigate).not.toHaveBeenCalled()
  })
})
