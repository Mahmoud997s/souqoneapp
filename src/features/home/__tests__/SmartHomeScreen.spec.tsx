import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { SmartHomeScreen } from '../components/SmartHomeScreen'
import { headerFullHeight, headerRowTop } from '../components/header/SmartHomeHeader'
import { useAuthStore } from '../../../store/authStore'

const mockPush = jest.fn()
const mockListProps: { current: any } = { current: null }

jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a) },
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: () => () => {}, isFocused: () => true }),
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

jest.mock('expo-image', () => {
  const { View } = require('react-native')
  return { Image: (p: any) => <View {...p} /> }
})

jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native')
  return {
    Ionicons: (p: any) => <View testID={`icon-${p.name}`} />,
    MaterialCommunityIcons: (p: any) => <View testID={`mci-${p.name}`} />,
  }
})

jest.mock('../../../hooks/useProfile', () => ({
  ...jest.requireActual('../../../hooks/useProfile'),
  useUnreadNotificationsCount: () => 4,
}))

// The list itself has its own spec; here it only shows what the screen gives it.
jest.mock('../components/HomeFeedList', () => {
  const R = require('react')
  const { View } = require('react-native')
  return {
    HomeFeedList: R.forwardRef((props: any, _ref: any) => {
      mockListProps.current = props
      return <View testID="home-feed-list">{props.ListTopComponent}</View>
    }),
  }
})

const renderScreen = () => render(<SmartHomeScreen />)

beforeEach(() => {
  mockPush.mockClear()
  useAuthStore.setState({ isLoggedIn: false, user: null } as any)
})

describe('SmartHomeScreen header and categories (prototype)', () => {
  it('draws the header: title, greeting, location pill, one search bar, chat, bell with its count', async () => {
    const ui = await renderScreen()
    expect(ui.getByText('ســوق ون')).toBeTruthy()
    expect(ui.getByText('أهلاً بك، ضيف')).toBeTruthy()
    expect(ui.getByText('حدد موقعك')).toBeTruthy()
    expect(ui.getAllByTestId('smart-home-search')).toHaveLength(1)
    expect(ui.getByText('عن ماذا تبحث اليوم؟ (سيارات، معدات، قطع غيار...)')).toBeTruthy()
    expect(ui.getByTestId('smart-home-chat-btn')).toBeTruthy()
    expect(ui.getByTestId('smart-home-bell-badge')).toBeTruthy()
    expect(ui.getByText('4')).toBeTruthy()
  })

  it('greets a signed-in user by name', async () => {
    useAuthStore.setState({ isLoggedIn: true, user: { id: 'u1', username: 'mahmoud', displayName: 'محمود' } } as any)
    const ui = await renderScreen()
    expect(ui.getByText('أهلاً بك، محمود')).toBeTruthy()
  })

  it('opens search, chat (sign in first for a guest) and notifications like the old home', async () => {
    const ui = await renderScreen()
    await fireEvent.press(ui.getByTestId('smart-home-search'))
    expect(mockPush).toHaveBeenLastCalledWith('/(tabs)/search')
    await fireEvent.press(ui.getByTestId('smart-home-bell-btn'))
    expect(mockPush).toHaveBeenLastCalledWith('/profile/notifications')
    await fireEvent.press(ui.getByTestId('smart-home-chat-btn'))
    const { loginRoute } = require('../../../navigation/listingRoutes')
    expect(mockPush).toHaveBeenLastCalledWith(loginRoute())

    useAuthStore.setState({ isLoggedIn: true, user: { id: 'u1', username: 'm' } } as any)
    const signedIn = await renderScreen()
    await fireEvent.press(signedIn.getByTestId('smart-home-chat-btn'))
    expect(mockPush).toHaveBeenLastCalledWith('/(tabs)/chat')
  })

  it('puts the 5-column grid at the top of the list, under the floating header', async () => {
    const ui = await renderScreen()
    expect(ui.getByTestId('smart-home-category-grid')).toBeTruthy()
    for (const id of ['cars', 'services', 'parts', 'equipment', 'buses', 'operators', 'browse']) {
      expect(ui.getByTestId(`smart-home-tile-${id}`)).toBeTruthy()
    }
    expect(mockListProps.current.topInset).toBe(headerFullHeight(44) + 12)
    expect(headerRowTop(44)).toBe(50)
    expect(headerRowTop(0)).toBe(18)
    expect(headerFullHeight(44)).toBe(44 + 6 + 44 + 64)
    expect(mockListProps.current.settleHeader).toBe(true)
  })

  it('a tile opens its section; the same tile again goes back to all', async () => {
    const ui = await renderScreen()
    await fireEvent.press(ui.getByTestId('smart-home-tile-cars'))
    expect(mockListProps.current.section).toBe('cars')
    expect(ui.getByTestId('smart-home-tile-cars').props.accessibilityState).toEqual({ selected: true })
    const ring = StyleSheet.flatten(ui.getByTestId('smart-home-tile-cars').props.style)
    expect(ring.borderColor).toBe('#009CB5')
    await fireEvent.press(ui.getByTestId('smart-home-tile-cars'))
    expect(mockListProps.current.section).toBe('all')
  })

  it('operators and browse all open their pages and keep the section', async () => {
    const ui = await renderScreen()
    await fireEvent.press(ui.getByTestId('smart-home-tile-operators'))
    expect(mockPush).toHaveBeenLastCalledWith('/equipment/operators/browse')
    await fireEvent.press(ui.getByTestId('smart-home-tile-browse'))
    expect(mockPush).toHaveBeenLastCalledWith('/(tabs)/search')
    expect(mockListProps.current.section).toBe('all')
  })

  it('a first section opened while the grid is folded keeps the header tabs in view', async () => {
    await renderScreen()
    const { firstOffsetFor } = mockListProps.current
    expect(firstOffsetFor(0)).toBe(0)
    expect(firstOffsetFor(60)).toBe(0)
    // Grid height is 0 before layout: the fold ends at 90 + 60 + 1.
    expect(firstOffsetFor(400)).toBe(151)
  })

  it('has the header tabs with the same seven entries, hidden until the grid folds', async () => {
    const ui = await renderScreen()
    for (const id of ['cars', 'services', 'parts', 'equipment', 'buses', 'operators', 'browse']) {
      expect(ui.getByTestId(`smart-home-tab-${id}`)).toBeTruthy()
    }
    expect(ui.getByTestId('smart-home-tab-indicator')).toBeTruthy()
  })
})
