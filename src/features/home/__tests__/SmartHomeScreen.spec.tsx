import React from 'react'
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

const renderScreen = () => render(<SmartHomeScreen flagOn waitingForFlag={false} />)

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
      expect(ui.getByTestId(`category-tile-${id}`)).toBeTruthy()
      // the app's own glass tile (CategoryTile), one glass shape inside the grid's shared glass
      expect(
        ui.queryAllByTestId(new RegExp(`^category-tile-glass-${id}-(glass-glass-(blur|liquid)|wash)$`)).length,
      ).toBe(1)
    }
    expect(mockListProps.current.topInset).toBe(headerFullHeight(44) + 12)
    expect(headerRowTop(44)).toBe(50)
    expect(headerRowTop(0)).toBe(18)
    expect(headerFullHeight(44)).toBe(44 + 6 + 44 + 64)
    expect(mockListProps.current.settleHeader).toBe(true)
  })

  const SECTION_PAGES: [string, string][] = [
    ['cars', '/cars'],
    ['services', '/services'],
    ['parts', '/parts'],
    ['equipment', '/equipment'],
    ['buses', '/buses'],
    ['operators', '/equipment/operators/browse'],
    ['browse', '/(tabs)/search'],
  ]

  it('each grid tile opens its section page, and the home list stays on all', async () => {
    const ui = await renderScreen()
    for (const [id, route] of SECTION_PAGES) {
      await fireEvent.press(ui.getByTestId(`category-tile-${id}`))
      expect(mockPush).toHaveBeenLastCalledWith(route)
    }
    expect(mockPush).toHaveBeenCalledTimes(SECTION_PAGES.length)
    expect(mockListProps.current.section).toBe('all')
    expect(ui.getByTestId('category-tile-cars').props.accessibilityState?.selected).toBeUndefined()
  })

  it('has the header tabs with the same seven entries and no selected tab', async () => {
    const ui = await renderScreen()
    for (const [id] of SECTION_PAGES) {
      const tab = ui.getByTestId(`smart-home-tab-${id}`)
      expect(tab.props.accessibilityRole).toBe('button')
      expect(tab.props.accessibilityState?.selected).toBeUndefined()
    }
    expect(ui.queryByTestId('smart-home-tab-indicator')).toBeNull()
  })
})
