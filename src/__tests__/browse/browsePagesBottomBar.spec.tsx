import React, { useEffect } from 'react'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { Text } from 'react-native'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack, router } from 'expo-router'
import { renderRouter, type RenderRouterResult } from 'expo-router/testing-library'
import TabsLayout from '../../../app/(tabs)/_layout'
import BusesBrowseScreen from '../../../app/buses/browse'
import CarsBrowseScreen from '../../../app/cars/browse'
import EquipmentLayout from '../../../app/equipment/_layout'
import EquipmentBrowseScreen from '../../../app/equipment/browse'
import OperatorsBrowseScreen from '../../../app/equipment/operators/browse'
import PartsBrowseScreen from '../../../app/parts/browse'
import ServicesBrowseScreen from '../../../app/services/browse'
import { apiClient } from '../../api/client'
import { NavVisibilityProvider } from '../../context/NavVisibilityContext'
import { useAuthStore } from '../../store/authStore'

jest.mock('../../api/client', () => ({ apiClient: { get: jest.fn() } }))

const LISTS = ['/cars', '/listings', '/buses', '/equipment', '/operators', '/parts', '/services']

function emptyAnswer(path: string): AxiosResponse {
  const page = { items: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } }
  return {
    data: LISTS.includes(path) ? page : [],
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: new AxiosHeaders() },
  }
}

const homeOpened = jest.fn()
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
  useEffect(() => homeOpened(), [])
  return <Text>home</Text>
}

const form = () => <Text>form</Text>

const pages = {
  _layout: Root,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': Home,
  '(tabs)/search': form,
  '(tabs)/post': form,
  '(tabs)/chat': form,
  '(tabs)/profile': form,
  'cars/browse': CarsBrowseScreen,
  'cars/new': form,
  'buses/browse': BusesBrowseScreen,
  'buses/new': form,
  'parts/browse': PartsBrowseScreen,
  'parts/new': form,
  'services/browse': ServicesBrowseScreen,
  'services/new': form,
  'equipment/_layout': EquipmentLayout,
  'equipment/browse': EquipmentBrowseScreen,
  'equipment/[id]': form,
  'equipment/new': form,
  'equipment/operators/browse': OperatorsBrowseScreen,
  'equipment/operators/add': form,
  'equipment/operators/[id]': form,
}

type SectionPage = '/cars/browse' | '/buses/browse' | '/parts/browse' | '/services/browse' | '/equipment/browse' | '/equipment/operators/browse'

async function openFromHome(section: SectionPage) {
  app = await renderRouter(pages, { initialUrl: '/' })
  await act(async () => router.push(section))
  expect(app.getPathname()).toBe(section)
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(apiClient.get).mockImplementation(async (path) => emptyAnswer(path))
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  useAuthStore.setState({
    isLoggedIn: true,
    user: { id: 'u1', username: 'owner', email: 'owner@example.com', role: 'USER', isVerified: true, createdAt: '2026-01-01' },
  })
})

afterEach(() => queryClient.clear())

describe('the bottom bar of the browse pages', () => {
  it.each([
    ['/cars/browse', '/cars/new'],
    ['/buses/browse', '/buses/new'],
    ['/parts/browse', '/parts/new'],
    ['/services/browse', '/services/new'],
    ['/equipment/browse', '/equipment/new'],
    ['/equipment/operators/browse', '/equipment/operators/add'],
  ] as const)('on %s, add opens %s', async (section, newListing) => {
    await openFromHome(section)
    await fireEvent.press(screen.getByTestId('tab-add'))
    await waitFor(() => expect(app.getPathname()).toBe(newListing))
  })
})

describe('moving between the equipment and its operators', () => {
  const equipmentRequests = () => jest.mocked(apiClient.get).mock.calls.filter(([path]) => path === '/equipment')

  it('operators opened straight from the home: «المعدات» opens the equipment, and going back from it reaches the home', async () => {
    await openFromHome('/equipment/operators/browse')

    await fireEvent.press(screen.getByText('المعدات'))
    expect(app.getPathname()).toBe('/equipment/browse')

    await act(async () => router.back())
    expect(app.getPathname()).toBe('/')
    expect(homeOpened).toHaveBeenCalledTimes(1)
  })

  it('operators opened from the equipment: «المعدات» returns to the page still open under them, without loading it again', async () => {
    await openFromHome('/equipment/browse')
    await fireEvent.press(screen.getByText('المشغلين'))
    expect(app.getPathname()).toBe('/equipment/operators/browse')

    await fireEvent.press(screen.getByText('المعدات'))
    expect(app.getPathname()).toBe('/equipment/browse')
    expect(equipmentRequests()).toHaveLength(1)

    await act(async () => router.back())
    expect(app.getPathname()).toBe('/')
  })
})
