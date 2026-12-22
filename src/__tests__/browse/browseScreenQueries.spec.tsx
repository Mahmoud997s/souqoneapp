import React from 'react'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { apiClient } from '../../api/client'
import BusesBrowseScreen from '../../../app/buses/browse'
import EquipmentBrowseScreen from '../../../app/equipment/browse'
import OperatorsBrowseScreen from '../../../app/equipment/operators/browse'
import PartsBrowseScreen from '../../../app/parts/browse'
import { NavVisibilityProvider } from '../../context/NavVisibilityContext'
import { FilterGlassTokens } from '../../constants/filterGlassTokens'

let mockRouteParams: { [name: string]: string } = {}

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => mockRouteParams,
  usePathname: () => '/browse',
  useSegments: () => ['browse'],
  useFocusEffect: jest.fn(),
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

jest.mock('../../api/client', () => ({ apiClient: { get: jest.fn() } }))

const mockedGet = jest.mocked(apiClient.get)

const LIST_PATHS = ['/buses', '/equipment', '/operators', '/parts']

function emptyResponseFor(path: string): AxiosResponse {
  const emptyPage = { items: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } }
  return {
    data: LIST_PATHS.includes(path) ? emptyPage : [],
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: new AxiosHeaders() },
  }
}

let queryClient: QueryClient

function listRequests(path: string) {
  return mockedGet.mock.calls.filter(([url]) => url === path).map(([, config]) => config?.params)
}

async function openScreen(browseScreen: React.ReactElement, routeParams: { [name: string]: string } = {}) {
  mockRouteParams = routeParams
  await render(
    <QueryClientProvider client={queryClient}>
      <NavVisibilityProvider>{browseScreen}</NavVisibilityProvider>
    </QueryClientProvider>
  )
}

describe('Browse screens: what each one asks the server for', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedGet.mockImplementation(async (path) => emptyResponseFor(path))
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  })

  afterEach(async () => {
    await cleanup()
    queryClient.clear()
  })

  it('buses: never sends a deal type the section does not have', async () => {
    await openScreen(<BusesBrowseScreen />, { dealType: 'WANTED', condition: 'USED' })

    await waitFor(() => expect(listRequests('/buses')).toEqual([{ condition: 'USED', page: 1, limit: 10 }]))
  })

  it.each([
    ['buses', <BusesBrowseScreen key="buses" />, '/buses', { page: 1, limit: 10 }],
    ['equipment', <EquipmentBrowseScreen key="equipment" />, '/equipment', { page: 1, limit: 30 }],
  ])('%s: searches for the text sent by the detail screen header', async (_section, browseScreen, path, paging) => {
    await openScreen(browseScreen, { search: 'كوماتسو' })

    await waitFor(() => expect(listRequests(path)).toEqual([{ search: 'كوماتسو', ...paging }]))
    expect(screen.getByDisplayValue('كوماتسو')).toBeTruthy()
  })

  it('operators: sends one request for the whole word, not one per letter', async () => {
    await openScreen(<OperatorsBrowseScreen />)
    const searchBox = screen.getByPlaceholderText('ابحث باسم المشغل، التخصص، أو المعدة...')
    for (const typed of ['ح', 'حف', 'حفار']) {
      await fireEvent.changeText(searchBox, typed)
    }

    await waitFor(() =>
      expect(listRequests('/operators')).toEqual([
        { page: 1, limit: 10 },
        { search: 'حفار', page: 1, limit: 10 },
      ])
    )
  })

  it('parts: highlights the originality tab that matches the filter in the route', async () => {
    await openScreen(<PartsBrowseScreen />, { isOriginal: 'true' })

    await waitFor(() => expect(listRequests('/parts')).toEqual([{ isOriginal: true, limit: 30, page: 1 }]))
    const activeColor = { color: FilterGlassTokens.tab.activeTextColor }
    expect(screen.getByText('أصلي وكالة')).toHaveStyle(activeColor)
    expect(screen.getByText('الكل')).not.toHaveStyle(activeColor)
  })
})
