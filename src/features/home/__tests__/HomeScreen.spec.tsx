import React from 'react'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HomeScreen } from '../components/HomeScreen'
import { loginRoute } from '../../../navigation/listingRoutes'
import { HOME_CATEGORIES } from '../../../constants/homeCategories'
import { useAuthStore } from '../../../store/authStore'
import { homeFeedApi } from '../api/homeFeed'
import { useHomeLocationStore } from '../location/homeLocationStore'
import { resetPhone } from '../../../__tests__/helpers/fakePhone'
import { page } from './fixtures'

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

jest.mock('expo-location', () => jest.requireActual('../../../__tests__/helpers/fakePhone').expoLocation)
jest.mock('../api/homeFeed', () => ({
  ...jest.requireActual('../api/homeFeed'),
  homeFeedApi: { getFeed: jest.fn(), getNewCount: jest.fn() },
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
  resetPhone()
  jest.mocked(homeFeedApi.getFeed).mockResolvedValue(page([]))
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
      params: { governorateId: '1', governorate: 'مسقط', wilayaId: '7', wilaya: 'السيب' },
    })
  })

  it('and on every service while the place is not known', async () => {
    const ui = await renderScreen()
    await fireEvent.press(ui.getByTestId('home-banner-services'))
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: '/services/browse', params: {} })
  })

  it('the equipment opens on what is for rent, wherever the home is', async () => {
    useHomeLocationStore.setState(SEEB)
    const ui = await renderScreen()
    await fireEvent.press(ui.getByTestId('home-banner-equipment'))
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: '/equipment/browse', params: { dealType: 'RENTAL' } })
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

describe('the place of the home', () => {
  it('goes with the ads, is named in the header, and is the one its sheet opens on', async () => {
    useHomeLocationStore.setState(SEEB)
    const ui = await renderScreen()
    await waitFor(() => expect(mockListProps.current.place).toEqual({ ready: true, params: { wilayaId: 7 } }))
    await fireEvent.press(ui.getByRole('button', { name: 'الموقع: مسقط، السيب' }))
    expect((await ui.findByTestId('home-location-wilaya-7')).props.accessibilityState).toEqual({ selected: true })
  })

  it('is the one the server says while the reader has picked none', async () => {
    const location = { source: 'profile', governorateId: 3, governorateName: 'ظفار', wilayaId: null, wilayaName: null } as const
    jest.mocked(homeFeedApi.getFeed).mockResolvedValue(page([], { location }))
    const ui = await renderScreen()
    expect(await ui.findByText('ظفار')).toBeTruthy()
    await fireEvent.press(ui.getByTestId('home-banner-services'))
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/services/browse',
      params: { governorateId: '3', governorate: 'ظفار' },
    })
  })
})
