import React from 'react'
import { AxiosError } from 'axios'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import FavoritesRoute from '../../../app/profile/favorites'
import { favoritesApi } from '../../api/favorites'
import { useAuthStore } from '../../store/authStore'
import { listSpy, reachEnd } from '../../features/browse/__tests__/browseList'
import { axiosOk, makeAuthUser } from '../helpers/typedFixtures'

let mockParams: { tab?: string } = {}
jest.mock('expo-router', () =>
  require('../helpers/mockExpoRouter').createExpoRouterMock({
    useLocalSearchParams: () => mockParams,
    useRouter: () => jest.requireMock('expo-router').router,
  }),
)
jest.mock('@shopify/flash-list', () => jest.requireActual('../../features/browse/__tests__/browseList').flashListOfViews())
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('../../api/favorites', () => ({ favoritesApi: { list: jest.fn(), ids: jest.fn(), add: jest.fn() } }))

const HIDDEN = { includeHiddenElements: true }
const EVERY_TYPE = 'LISTING,BUS_LISTING,EQUIPMENT_LISTING,OPERATOR_LISTING,SPARE_PART,CAR_SERVICE'

const ad = (id: string, title: string) => ({ id, title, user: { id: 'seller-1', displayName: 'أحمد الهنائي' } })
/** As GET /favorites answers: the ad sits under its own section's name. */
const SAVED = {
  LISTING: { entityType: 'LISTING', entityId: 'car-1', listing: ad('car-1', 'تويوتا كامري') },
  BUS_LISTING: { entityType: 'BUS_LISTING', entityId: 'bus-1', busListing: ad('bus-1', 'تويوتا كوستر') },
  EQUIPMENT_LISTING: { entityType: 'EQUIPMENT_LISTING', entityId: 'eq-1', equipmentListing: ad('eq-1', 'رافعة شوكية') },
  SPARE_PART: { entityType: 'SPARE_PART', entityId: 'part-1', sparePart: ad('part-1', 'فلتر هواء') },
  CAR_SERVICE: { entityType: 'CAR_SERVICE', entityId: 'srv-1', carService: ad('srv-1', 'فحص كمبيوتر') },
  OPERATOR_LISTING: { entityType: 'OPERATOR_LISTING', entityId: 'op-1', operatorListing: ad('op-1', 'مشغل حفار') },
}

const pageOf = (items: object[], page = 1, totalPages = 1) =>
  axiosOk({ items, meta: { page, limit: 20, total: items.length, totalPages } })

const list = jest.mocked(favoritesApi.list)

let client: QueryClient

async function open() {
  await render(
    <QueryClientProvider client={client}>
      <FavoritesRoute />
    </QueryClientProvider>,
  )
  await waitFor(() => expect(screen.queryByTestId('favorites-skeleton')).toBeNull())
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID))
const shows = (title: string) => screen.queryByText(title, HIDDEN) !== null

beforeEach(() => {
  jest.clearAllMocks()
  mockParams = {}
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  useAuthStore.setState({ isLoggedIn: true, user: makeAuthUser({ id: 'viewer-1' }) })
  list.mockResolvedValue(pageOf([SAVED.LISTING, SAVED.BUS_LISTING]))
  jest.mocked(favoritesApi.ids).mockResolvedValue(axiosOk(['LISTING:car-1', 'BUS_LISTING:bus-1']))
})

afterEach(() => client.clear())

describe('the saved ads', () => {
  it.each(Object.entries(SAVED))('shows a saved %s on its card', async (type, row) => {
    list.mockResolvedValue(pageOf([row]))
    await open()
    expect(screen.getAllByTestId(type === 'OPERATOR_LISTING' ? 'operator-card' : 'listing-card')).toHaveLength(1)
  })

  it('asks for the sections the app shows, a page at a time', async () => {
    await open()
    expect(list).toHaveBeenCalledWith({ type: EVERY_TYPE, page: 1, limit: 20 })
    expect(listSpy.props.maintainVisibleContentPosition).toEqual({ disabled: true })
    expect(screen.getByText('تويوتا كوستر', HIDDEN)).toBeTruthy()
    await fireEvent.press(screen.getAllByTestId('listing-card-open')[1])
    expect(router.push).toHaveBeenCalledWith({ pathname: '/buses/[id]', params: { id: 'bus-1' } })
  })

  it.each([
    ['cars', 'LISTING'],
    ['buses', 'BUS_LISTING'],
    ['parts', 'SPARE_PART'],
    ['services', 'CAR_SERVICE'],
    ['equipment', 'EQUIPMENT_LISTING,OPERATOR_LISTING'],
  ])('asks the server for the %s tab', async (tab, type) => {
    await open()
    await press(`favorites-tab-${tab}`)
    await waitFor(() => expect(list).toHaveBeenCalledWith({ type, page: 1, limit: 20 }))
    expect(screen.getByTestId(`favorites-tab-${tab}`).props.accessibilityState).toEqual({ selected: true })
  })

  it('opens on the tab the address asks for', async () => {
    mockParams = { tab: 'سيارات' }
    await open()
    expect(list).toHaveBeenCalledWith({ type: 'LISTING', page: 1, limit: 20 })
    expect(list).toHaveBeenCalledTimes(1)
  })

  it('reads the next page at the end of the list, and keeps the first when it fails', async () => {
    list.mockImplementation(async ({ page }) =>
      page === 1 ? pageOf([SAVED.LISTING], 1, 2) : pageOf([SAVED.SPARE_PART], 2, 2),
    )
    await open()
    list.mockRejectedValueOnce(new Error('down'))

    await reachEnd()
    await waitFor(() => expect(screen.getByTestId('favorites-more-failed')).toBeTruthy())
    expect(shows('تويوتا كامري')).toBe(true)
    expect(screen.queryByTestId('stale-data-banner')).toBeNull()

    await press('favorites-more-failed-retry')
    await waitFor(() => expect(shows('فلتر هواء')).toBe(true))
    expect(list).toHaveBeenLastCalledWith({ type: EVERY_TYPE, page: 2, limit: 20 })
  })

  it('takes an ad out of the list when its heart is pressed', async () => {
    await open()
    jest.mocked(favoritesApi.add).mockResolvedValue(axiosOk({ favorited: false }))
    list.mockResolvedValue(pageOf([SAVED.BUS_LISTING]))

    // The hearts fill when the saved ids arrive, which can be after the ads themselves.
    const hearts = await screen.findAllByRole('button', { name: 'إزالة من المفضلة' })
    await fireEvent.press(hearts[0])

    await waitFor(() => expect(shows('تويوتا كامري')).toBe(false))
    expect(favoritesApi.add).toHaveBeenCalledWith('LISTING', 'car-1')
    expect(shows('تويوتا كوستر')).toBe(true)
  })
})

describe('the states of the page', () => {
  it('shows the shape of the cards while they load', async () => {
    list.mockReturnValue(new Promise(() => undefined))
    await render(
      <QueryClientProvider client={client}>
        <FavoritesRoute />
      </QueryClientProvider>,
    )
    await act(async () => undefined)
    expect(screen.getAllByTestId('card-skeleton')).toHaveLength(3)
  })

  it('invites to browse when nothing is saved', async () => {
    list.mockResolvedValue(pageOf([]))
    await open()
    expect(screen.getByText('لا توجد مفضلة')).toBeTruthy()
    await press('favorites-empty-browse')
    expect(router.push).toHaveBeenCalledWith('/(tabs)/search')
  })

  it('says why the list could not be read, with no tabs over it, and tries again', async () => {
    list.mockRejectedValueOnce(new AxiosError('Network Error', 'ERR_NETWORK'))
    await open()
    expect(screen.getByText('لا يوجد اتصال بالإنترنت')).toBeTruthy()
    expect(screen.queryByTestId('favorites-tab')).toBeNull()

    await press('favorites-error-retry')
    await waitFor(() => expect(shows('تويوتا كامري')).toBe(true))
  })

  it('keeps the tabs when one tab fails, so the others stay reachable', async () => {
    await open()
    list.mockRejectedValueOnce(new Error('down'))
    await press('favorites-tab-cars')
    await waitFor(() => expect(screen.getByTestId('favorites-error')).toBeTruthy())
    expect(screen.getByTestId('favorites-tab')).toBeTruthy()
  })

  it('keeps the list under a warning when a pull fails', async () => {
    await open()
    list.mockRejectedValueOnce(new Error('down'))

    await act(async () => listSpy.props.onRefresh?.())

    await waitFor(() => expect(screen.getByTestId('stale-data-banner')).toBeTruthy())
    expect(shows('تويوتا كامري')).toBe(true)
  })
})
