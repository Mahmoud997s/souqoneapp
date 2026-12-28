import React, { useEffect } from 'react'
import { DeviceEventEmitter, processColor, Text } from 'react-native'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack, router } from 'expo-router'
import { renderRouter, type RenderRouterResult } from 'expo-router/testing-library'
import type { SharedValue } from 'react-native-reanimated'
import TabsLayout from '../../../app/(tabs)/_layout'
import { chatApi } from '../../api/chat'
import { SectionBottomBar } from '../../components/navigation/SectionBottomBar'
import { Colors } from '../../constants/colors'
import { NavVisibilityProvider, useNavVisibility } from '../../context/NavVisibilityContext'
import { useAuthStore } from '../../store/authStore'
import type { ChatRoom } from '../../types/listing.types'

jest.mock('../../api/chat', () => ({ chatApi: { getRooms: jest.fn() } }))

const getRooms = jest.mocked(chatApi.getRooms)
const homeOpened = jest.fn()
const addPressed = jest.fn()
const sectionAddPressed = jest.fn()
let barHidden: SharedValue<boolean>
let queryClient: QueryClient
let app: RenderRouterResult

function Root() {
  return (
    <QueryClientProvider client={queryClient}>
      <NavVisibilityProvider>
        <Stack />
      </NavVisibilityProvider>
    </QueryClientProvider>
  )
}

function Home() {
  barHidden = useNavVisibility().barHidden
  useEffect(() => homeOpened(), [])
  return <Text>home</Text>
}

function PostCategory() {
  useEffect(() => addPressed(), [])
  return <Text>post category</Text>
}

const pages = {
  _layout: Root,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': Home,
  '(tabs)/search': () => <Text>search</Text>,
  '(tabs)/post': () => <Text>post</Text>,
  '(tabs)/chat': () => <Text>chat</Text>,
  '(tabs)/profile': () => <Text>profile</Text>,
  '(modals)/post-category': PostCategory,
  '(auth)/login': () => <Text>login</Text>,
  'cars/browse': () => <SectionBottomBar onAddPress={sectionAddPressed} />,
}

function signIn(isLoggedIn: boolean) {
  useAuthStore.setState({ isLoggedIn })
}

function unreadRooms(...counts: number[]) {
  const rooms = counts.map((unreadCount, i): Partial<ChatRoom> => ({ id: `room-${i}`, unreadCount }))
  getRooms.mockResolvedValue({ data: rooms } as Awaited<ReturnType<typeof chatApi.getRooms>>)
}

const barTabs = () => screen.getAllByRole('tab').map((tab) => tab.props.testID)
async function openPage(initialUrl: string) {
  app = await renderRouter(pages, { initialUrl })
}

beforeEach(() => {
  jest.clearAllMocks()
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  signIn(true)
  unreadRooms()
})

afterEach(() => queryClient.clear())

describe('the bar on the main tabs', () => {
  it('shows a member four tabs and the add button', async () => {
    await openPage('/')
    expect(barTabs()).toEqual(['tab-index', 'tab-search', 'tab-chat', 'tab-profile'])
    expect(screen.getByRole('button', { name: 'أضف إعلان' })).toBeTruthy()
  })

  it.each(['/', '/search'])('covers %s behind it in the colour of the page', async (url) => {
    await openPage(url)
    const [fade] = screen.getByTestId('white-bottom-bar').children
    expect(typeof fade === 'string' ? null : fade.props.colors).toEqual([Colors.page, Colors.page, Colors.pageClear].map(processColor))
  })

  it('shows a visitor the four tabs alone', async () => {
    signIn(false)
    await openPage('/')
    expect(barTabs()).toEqual(['tab-index', 'tab-search', 'tab-chat', 'tab-profile'])
    expect(screen.queryByRole('button', { name: 'أضف إعلان' })).toBeNull()
  })

  it('writes the name of the open tab only; the others keep theirs for the screen reader', async () => {
    await openPage('/')
    expect(screen.getByText('الرئيسية')).toBeTruthy()
    expect(screen.queryByText('البحث')).toBeNull()

    await fireEvent.press(screen.getByRole('tab', { name: 'البحث' }))

    expect(app.getPathname()).toBe('/search')
    expect(screen.getByRole('tab', { name: 'البحث', selected: true })).toBeTruthy()
    expect(screen.getByText('البحث')).toBeTruthy()
    expect(screen.queryByText('الرئيسية')).toBeNull()
  })

  it('opens the page to add from', async () => {
    await openPage('/')
    await fireEvent.press(screen.getByTestId('tab-add'))
    expect(addPressed).toHaveBeenCalledTimes(1)
    expect(app.getPathname()).toBe('/post-category')
  })

  it.each(['chat', 'profile'])('sends a visitor who presses %s to sign in, and back to it after', async (tab) => {
    signIn(false)
    await openPage('/')
    await fireEvent.press(screen.getByTestId(`tab-${tab}`))
    expect(app.getPathname()).toBe('/login')
    expect(app.getSearchParams()).toEqual({ redirect: `/(tabs)/${tab}` })
  })

  it('leaves the account page without a bar', async () => {
    await openPage('/')
    await fireEvent.press(screen.getByTestId('tab-profile'))
    expect(app.getPathname()).toBe('/profile')
    expect(screen.queryByTestId('white-bottom-bar')).toBeNull()
  })

  it('gives its place to the keyboard', async () => {
    await openPage('/')
    await act(async () => {
      DeviceEventEmitter.emit('keyboardWillShow')
      DeviceEventEmitter.emit('keyboardDidShow')
    })
    expect(screen.queryByTestId('white-bottom-bar')).toBeNull()
  })

  it('comes back when another tab opens after a scroll hid it', async () => {
    await openPage('/')
    barHidden.value = true
    await fireEvent.press(screen.getByTestId('tab-search'))
    expect(barHidden.value).toBe(false)
  })
})

describe('the unread count on the chat tab', () => {
  it('is left out when nothing is unread', async () => {
    unreadRooms(0)
    await openPage('/')
    await waitFor(() => expect(getRooms).toHaveBeenCalled())
    expect(screen.queryByTestId('tab-chat-badge')).toBeNull()
    expect(screen.getByRole('tab', { name: 'رسائل' })).toBeTruthy()
  })

  it.each([
    [[2, 1], '3'],
    [[60, 45], '99+'],
  ])('adds up %j as %s, and says it', async (counts, shown) => {
    unreadRooms(...counts)
    await openPage('/')
    expect(await screen.findByText(shown)).toBeTruthy()
    expect(screen.getByRole('tab', { name: `رسائل، ${shown} غير مقروءة` })).toBeTruthy()
  })

  it('is not asked for on behalf of a visitor', async () => {
    signIn(false)
    await openPage('/')
    expect(getRooms).not.toHaveBeenCalled()
  })
})

describe('the bar on a section', () => {
  async function openSectionFrom(tab: '/' | '/search') {
    await openPage(tab)
    await act(async () => router.push('/cars/browse'))
    expect(app.getPathname()).toBe('/cars/browse')
  }

  it('has none of its tabs selected', async () => {
    await openSectionFrom('/')
    expect(screen.queryByRole('tab', { selected: true })).toBeNull()
  })

  it("opens the section's own form, without passing it the press", async () => {
    await openSectionFrom('/')
    await fireEvent.press(screen.getByTestId('tab-add'))
    expect(sectionAddPressed.mock.calls).toEqual([[]])
  })

  it.each([
    ['tab-index', '/'],
    ['tab-search', '/search'],
    ['tab-chat', '/chat'],
    ['tab-profile', '/profile'],
  ])('%s goes back to the main tabs that are already open', async (tab, pathname) => {
    await openSectionFrom('/')
    await fireEvent.press(screen.getByTestId(tab))
    expect(app.getPathname()).toBe(pathname)
    expect(homeOpened).toHaveBeenCalledTimes(1)
  })

  it('«الرئيسية» opens the home, not the search tab the section was opened from', async () => {
    await openSectionFrom('/search')
    await fireEvent.press(screen.getByTestId('tab-index'))
    expect(app.getPathname()).toBe('/')
  })

  it('«الرئيسية» opens the home when a link opened the section', async () => {
    await openPage('/cars/browse')
    await fireEvent.press(screen.getByTestId('tab-index'))
    expect(app.getPathname()).toBe('/')
    expect(router.canGoBack()).toBe(false)
  })

  it('shows itself on a section opened from a scrolled home', async () => {
    await openPage('/')
    barHidden.value = true
    await act(async () => router.push('/cars/browse'))
    expect(barHidden.value).toBe(false)
  })
})
