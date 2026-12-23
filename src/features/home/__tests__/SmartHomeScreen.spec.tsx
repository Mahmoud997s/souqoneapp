import React from 'react'
import { act, fireEvent, render } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SmartHomeScreen } from '../components/SmartHomeScreen'
import { headerContentTop, headerFullHeight, headerRowTop } from '../../../components/navigation/BrandHeader'
import { useAuthStore } from '../../../store/authStore'
import { useHomeLocationStore } from '../location/homeLocationStore'

const mockPush = jest.fn()
const mockListProps: { current: any } = { current: null }

jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a) },
  useIsFocused: () => true,
  usePathname: () => '/',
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

const mockLocation = {
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}
jest.mock('expo-location', () => ({
  Accuracy: { Low: 2 },
  getForegroundPermissionsAsync: (...a: unknown[]) => mockLocation.getForegroundPermissionsAsync(...a),
  requestForegroundPermissionsAsync: (...a: unknown[]) => mockLocation.requestForegroundPermissionsAsync(...a),
  getLastKnownPositionAsync: (...a: unknown[]) => mockLocation.getLastKnownPositionAsync(...a),
  getCurrentPositionAsync: (...a: unknown[]) => mockLocation.getCurrentPositionAsync(...a),
}))

jest.mock('../../../api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn(async () => [{ id: 1, nameAr: 'مسقط', nameEn: 'Muscat' }]),
    getWilayas: jest.fn(async () => [{ id: 7, nameAr: 'السيب', nameEn: 'Seeb' }]),
  },
}))

let queryClient: QueryClient
const withQuery = (ui: React.ReactElement) => <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
const renderScreen = () => render(withQuery(<SmartHomeScreen flagOn waitingForFlag={false} />))

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  mockPush.mockClear()
  for (const fn of Object.values(mockLocation)) fn.mockReset()
  mockLocation.getForegroundPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true })
  useHomeLocationStore.setState({ choice: { kind: 'none' }, introSeen: true, hydrated: false })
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

  it('puts the categories card at the top of the list, under the floating header', async () => {
    const ui = await renderScreen()
    expect(ui.getByTestId('smart-home-category-card')).toBeTruthy()
    for (const id of ['cars', 'services', 'parts', 'equipment', 'buses', 'operators']) {
      expect(ui.getByTestId(`category-tile-${id}`)).toBeTruthy()
      // one glass face per tile, a brand icon square with a glass edge, and a face-only chevron
      expect(ui.getByTestId(`category-tile-${id}-face`)).toBeTruthy()
      expect(ui.getByTestId(`category-tile-${id}-icon-edge`)).toBeTruthy()
      expect(ui.getByTestId(`category-tile-${id}-chevron`)).toBeTruthy()
      expect(ui.queryAllByTestId(new RegExp(`^category-tile-${id}-chevron-glass`)).length).toBe(0)
    }
    // the browse entry is the wide brand bar with the white rim
    expect(ui.getByTestId('category-tile-browse-fill-edge')).toBeTruthy()
    expect(ui.queryByTestId('category-tile-browse-face')).toBeNull()
    expect(mockListProps.current.topInset).toBe(headerContentTop(44))
    expect(headerContentTop(44)).toBe(headerFullHeight(44) + 12)
    expect(headerRowTop(44)).toBe(42)
    expect(headerRowTop(0)).toBe(10)
    expect(headerFullHeight(44)).toBe(42 + 44 + 69 + 4)
    expect(mockListProps.current.settleHeader).toBe(true)
  })

  const SECTION_PAGES: [string, string][] = [
    ['cars', '/cars/browse'],
    ['services', '/services/browse'],
    ['parts', '/parts/browse'],
    ['equipment', '/equipment/browse'],
    ['buses', '/buses/browse'],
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

describe('SmartHomeScreen place (plan D15, G5)', () => {
  it('holds the feed until the saved place and the permission are known, then asks once', async () => {
    let resolvePermission: (v: unknown) => void = () => {}
    mockLocation.getForegroundPermissionsAsync.mockReturnValue(new Promise((r) => (resolvePermission = r)))
    const ui = await renderScreen()
    expect(mockListProps.current.flagOn).toBe(false)
    expect(mockListProps.current.waitingForFlag).toBe(true)
    await act(async () => resolvePermission({ status: 'undetermined', canAskAgain: true }))
    expect(mockListProps.current.flagOn).toBe(true)
    expect(mockListProps.current.waitingForFlag).toBe(false)
    expect(mockListProps.current.location).toBeUndefined()
    expect(ui.queryByTestId('home-location-sheet')).toBeNull()
  })

  it('sends a picked wilaya with the feed and shows it in the pill', async () => {
    useHomeLocationStore.setState({
      choice: { kind: 'manual', wilayaId: 7, wilayaName: 'السيب', governorateId: 1, governorateName: 'مسقط' },
      introSeen: true,
      hydrated: true,
    })
    const ui = await renderScreen()
    await act(async () => {})
    expect(mockListProps.current.location).toEqual({ wilayaId: 7 })
    expect(ui.getByText('السيب، مسقط')).toBeTruthy()
  })

  it('shows the server place (the profile governorate) when nothing was picked', async () => {
    const ui = await renderScreen()
    await act(async () => {})
    await act(async () =>
      mockListProps.current.onServerLocation({
        source: 'profile',
        governorateId: 3,
        governorateName: 'ظفار',
        wilayaId: null,
        wilayaName: null,
      }),
    )
    expect(ui.getByText('ظفار')).toBeTruthy()
  })

  it('opens the chooser from the header pill', async () => {
    const ui = await renderScreen()
    await act(async () => {})
    await fireEvent.press(ui.getByTestId('smart-home-location-pill'))
    expect(ui.getByTestId('home-location-chooser')).toBeTruthy()
  })

  it('with the flag off reads no permission, asks nothing and opens no sheet (privacy, as on the old home)', async () => {
    useHomeLocationStore.setState({ choice: { kind: 'none' }, introSeen: false, hydrated: false })
    const ui = await render(withQuery(<SmartHomeScreen flagOn={false} waitingForFlag={false} />))
    await act(async () => {})
    expect(mockLocation.getForegroundPermissionsAsync).not.toHaveBeenCalled()
    expect(mockLocation.requestForegroundPermissionsAsync).not.toHaveBeenCalled()
    expect(mockLocation.getLastKnownPositionAsync).not.toHaveBeenCalled()
    expect(useHomeLocationStore.getState().hydrated).toBe(false)
    expect(mockListProps.current.location).toBeUndefined()
    expect(ui.queryByTestId('home-location-sheet')).toBeNull()
  })
})
