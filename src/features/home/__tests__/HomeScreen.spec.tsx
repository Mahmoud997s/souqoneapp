import React from 'react'
import { act, fireEvent, render } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HomeScreen } from '../components/HomeScreen'
import { loginRoute } from '../../../navigation/listingRoutes'
import { HOME_CATEGORIES } from '../../../constants/homeCategories'
import { useAuthStore } from '../../../store/authStore'
import { useHomeLocationStore } from '../location/homeLocationStore'

const mockPush = jest.fn()
const mockListProps: { current: any } = { current: null }

const mockTab = { press: () => {}, isFocused: true }
const mockGoHome = jest.fn()

jest.mock('expo-router', () => {
  const router = { push: (...a: unknown[]) => mockPush(...a) }
  const tab = {
    addListener: (_event: string, listener: () => void) => {
      mockTab.press = listener
      return () => {}
    },
    isFocused: () => mockTab.isFocused,
  }
  return { router, useRouter: () => router, useIsFocused: () => true, usePathname: () => '/', useNavigation: () => tab }
})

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
jest.mock('../components/list/HomeList', () => {
  const { useImperativeHandle } = require('react')
  const { View } = require('react-native')
  return {
    HomeList: (props: any) => {
      mockListProps.current = props
      useImperativeHandle(props.ref, () => ({ goHome: mockGoHome }))
      return (
        <View>
          {props.header}
          {props.top}
        </View>
      )
    },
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
const renderScreen = () => render(withQuery(<HomeScreen />))

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  mockPush.mockClear()
  mockGoHome.mockClear()
  for (const fn of Object.values(mockLocation)) fn.mockReset()
  mockLocation.getForegroundPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true })
  useHomeLocationStore.setState({ choice: { kind: 'none' }, introSeen: true, hydrated: false })
  useAuthStore.setState({ isLoggedIn: false, user: null } as any)
})

const MEMBER = { isLoggedIn: true, user: { id: 'u1', username: 'm' } } as any
const SEEB = {
  choice: { kind: 'manual', wilayaId: 7, wilayaName: 'السيب', governorateId: 1, governorateName: 'مسقط' },
  introSeen: true,
  hydrated: true,
} as const

describe('HomeScreen', () => {
  it('puts the header, the sections and the banners over the ads, and nothing of the old header', async () => {
    const ui = await renderScreen()
    for (const id of ['home-header', 'home-rings', 'home-banners', 'home-grid']) expect(ui.getByTestId(id)).toBeTruthy()
    expect(ui.queryByText(/أهلاً بك/)).toBeNull()
    expect(ui.queryByLabelText('المحادثات')).toBeNull()
  })

  it('opens search and the notifications from the header', async () => {
    const ui = await renderScreen()
    await fireEvent.press(ui.getByRole('button', { name: 'البحث' }))
    expect(mockPush).toHaveBeenLastCalledWith('/(tabs)/search')
    await fireEvent.press(ui.getByRole('button', { name: 'الإشعارات، 4 غير مقروءة' }))
    expect(mockPush).toHaveBeenLastCalledWith('/profile/notifications')
  })

  it.each([
    ['cars', '/cars/browse'],
    ['services', '/services/browse'],
    ['parts', '/parts/browse'],
    ['equipment', '/equipment/browse'],
    ['buses', '/buses/browse'],
    ['operators', '/equipment/operators/browse'],
  ])('%s opens its page from its ring, its picture and the bar', async (id, route) => {
    const ui = await renderScreen()
    await fireEvent.press(ui.getByTestId(`home-ring-${id}`))
    await fireEvent.press(ui.getByTestId(`home-tile-${id}`))
    mockListProps.current.onOpenCategory(HOME_CATEGORIES.find((category) => category.id === id))
    expect(mockPush.mock.calls).toEqual([[route], [route], [route]])
  })

  it('shows the section picked in the list', async () => {
    await renderScreen()
    expect(mockListProps.current.section).toBe('all')
    await act(async () => mockListProps.current.onSelectSection('buses'))
    expect(mockListProps.current.section).toBe('buses')
  })

  it('sends a press on the home tab to the list, only while the home is open', async () => {
    await renderScreen()
    mockTab.isFocused = false
    mockTab.press()
    expect(mockGoHome).not.toHaveBeenCalled()
    mockTab.isFocused = true
    mockTab.press()
    expect(mockGoHome).toHaveBeenCalledTimes(1)
  })

  it('asks a guest to sign in before adding an ad, then goes on to it', async () => {
    await renderScreen()
    mockListProps.current.onAddListing()
    expect(mockPush).toHaveBeenLastCalledWith(loginRoute('/(modals)/post-category'))
    await act(async () => useAuthStore.setState(MEMBER))
    mockListProps.current.onAddListing()
    expect(mockPush).toHaveBeenLastCalledWith('/(modals)/post-category')
  })
})

describe('the banners of the home', () => {
  it.each([
    ['post', '/(modals)/post-category'],
    ['operator', '/equipment/operators/add'],
  ])('%s opens its page for a member, after a guest has signed in', async (id, route) => {
    const ui = await renderScreen()
    await fireEvent.press(ui.getByTestId(`home-banner-${id}`))
    expect(mockPush).toHaveBeenLastCalledWith(loginRoute(route))
    await act(async () => useAuthStore.setState(MEMBER))
    await fireEvent.press(ui.getByTestId(`home-banner-${id}`))
    expect(mockPush).toHaveBeenLastCalledWith(route)
  })

  it('the services near you open on the place of the home', async () => {
    useHomeLocationStore.setState(SEEB)
    const ui = await renderScreen()
    await fireEvent.press(ui.getByTestId('home-banner-services'))
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/services/browse',
      params: { governorateId: '1', governorate: 'مسقط', wilayaId: '7' },
    })
  })

  it('and on every service while the place is not known', async () => {
    const ui = await renderScreen()
    await act(async () =>
      mockListProps.current.onServerLocation({
        source: 'none',
        governorateId: null,
        governorateName: null,
        wilayaId: null,
        wilayaName: null,
      }),
    )
    await fireEvent.press(ui.getByTestId('home-banner-services'))
    expect(mockPush).toHaveBeenLastCalledWith('/services/browse')
  })
})

describe('HomeScreen with an account waiting to be deleted', () => {
  it('says so under the header, and nothing for any other account', async () => {
    useAuthStore.setState({ isLoggedIn: true, user: { id: 'u1', deletionScheduledAt: '2027-01-20T10:00:00.000Z' } } as any)
    const ui = await renderScreen()
    expect(ui.getByTestId('deletion-scheduled-banner')).toBeTruthy()
    await act(async () => useAuthStore.setState({ user: { id: 'u1', deletionScheduledAt: null } } as any))
    expect(ui.queryByTestId('deletion-scheduled-banner')).toBeNull()
  })
})

describe('HomeScreen place (plan D15, G5)', () => {
  it('holds the feed until the saved place and the permission are known, then asks once', async () => {
    let resolvePermission: (v: unknown) => void = () => {}
    mockLocation.getForegroundPermissionsAsync.mockReturnValue(new Promise((r) => (resolvePermission = r)))
    const ui = await renderScreen()
    expect(mockListProps.current.place.ready).toBe(false)
    await act(async () => resolvePermission({ status: 'undetermined', canAskAgain: true }))
    expect(mockListProps.current.place).toMatchObject({ ready: true, params: undefined })
    expect(ui.queryByTestId('home-location-sheet')).toBeNull()
  })

  it('sends a picked wilaya with the feed and shows it in the header', async () => {
    useHomeLocationStore.setState(SEEB)
    const ui = await renderScreen()
    await act(async () => {})
    expect(mockListProps.current.place).toMatchObject({ ready: true, params: { wilayaId: 7 } })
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
    await fireEvent.press(ui.getByTestId('home-banner-services'))
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/services/browse',
      params: { governorateId: '3', governorate: 'ظفار' },
    })
  })

  it('opens the chooser from the header', async () => {
    const ui = await renderScreen()
    await act(async () => {})
    await fireEvent.press(ui.getByTestId('home-place'))
    expect(ui.getByTestId('home-location-chooser')).toBeTruthy()
  })
})
