import React from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import MyListingsRoute from '../../../app/profile/my-listings'
import { busesApi } from '../../api/buses'
import { equipmentApi } from '../../api/equipment'
import { listingsApi } from '../../api/listings'
import { partsApi } from '../../api/parts'
import { servicesApi } from '../../api/services'
import { usersApi } from '../../api/users'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import type { ListingCounts, MySection } from '../../types/my-listings.types'
import { listSpy, reachEnd } from '../../features/browse/__tests__/browseList'
import { axiosOk, makeAuthUser } from '../helpers/typedFixtures'

jest.mock('expo-router', () =>
  require('../helpers/mockExpoRouter').createExpoRouterMock({
    useRouter: () => jest.requireMock('expo-router').router,
  }),
)
jest.mock('@shopify/flash-list', () => jest.requireActual('../../features/browse/__tests__/browseList').flashListOfViews())
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('../../api/listings', () => ({ listingsApi: { getMy: jest.fn() } }))
jest.mock('../../api/buses', () => ({ busesApi: { getMy: jest.fn() } }))
jest.mock('../../api/equipment', () => ({ equipmentApi: { getMy: jest.fn(), getMyOperators: jest.fn() } }))
jest.mock('../../api/parts', () => ({ partsApi: { getMy: jest.fn() } }))
jest.mock('../../api/services', () => ({ servicesApi: { getMy: jest.fn() } }))
jest.mock('../../api/users', () => ({ usersApi: { getListingCounts: jest.fn() } }))
jest.mock('../../api/notifications', () => ({
  notificationsApi: { getUnreadCount: jest.fn(async () => ({ data: { count: 3 } })) },
}))

const HIDDEN = { includeHiddenElements: true }
const SECTIONS: MySection[] = ['cars', 'buses', 'equipment', 'parts', 'services', 'operators']
const NO_STATUSES = { DRAFT: 0, ACTIVE: 0, SOLD: 0, RENTED: 0, ARCHIVED: 0, SUSPENDED: 0 }

/** What the server counts: each section's listings by status. */
function counts(held: Partial<Record<MySection, Partial<typeof NO_STATUSES>>>): ListingCounts {
  const sections = Object.fromEntries(
    SECTIONS.map((section) => {
      const statuses = { ...NO_STATUSES, ...held[section] }
      return [section, { statuses, total: Object.values(statuses).reduce((sum, one) => sum + one, 0) }]
    }),
  ) as ListingCounts['sections']
  return { sections, total: Object.values(sections).reduce((sum, one) => sum + one.total, 0) }
}

const ad = (id: string, changes: object = {}) => ({
  id,
  title: id,
  status: 'ACTIVE',
  dealType: 'SALE',
  version: 1,
  price: 100,
  images: [],
  ...changes,
})

/** Each section's answer, typed loosely: the page reads only the fields a card draws. */
const pageOf = (items: object[], page = 1, totalPages = 1) =>
  axiosOk({ items, meta: { page, limit: 20, total: items.length, totalPages } }) as never

const lists = {
  cars: jest.mocked(listingsApi.getMy),
  buses: jest.mocked(busesApi.getMy),
  equipment: jest.mocked(equipmentApi.getMy),
  parts: jest.mocked(partsApi.getMy),
  services: jest.mocked(servicesApi.getMy),
  operators: jest.mocked(equipmentApi.getMyOperators),
}

const askedSections = () => SECTIONS.filter((section) => lists[section].mock.calls.length > 0)

let client: QueryClient

async function open() {
  await render(
    <QueryClientProvider client={client}>
      <MyListingsRoute />
    </QueryClientProvider>,
  )
  await waitFor(() => expect(screen.queryByTestId('my-listings-loading')).toBeNull())
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID))
const shows = (title: string) => screen.queryByText(title, HIDDEN) !== null

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  useAuthStore.setState({ isLoggedIn: true, user: makeAuthUser({ id: 'owner-1' }) })
  jest.mocked(usersApi.getListingCounts).mockResolvedValue(axiosOk(counts({ cars: { ACTIVE: 25, SOLD: 1 }, parts: { ARCHIVED: 1 } })))
  lists.cars.mockImplementation(async (params) =>
    params?.page === 2 ? pageOf([ad('سيارة ثانية')], 2, 2) : pageOf([ad('سيارة أولى')], 1, 2),
  )
  lists.parts.mockResolvedValue(pageOf([ad('فلتر', { status: 'ARCHIVED' })]))
  lists.buses.mockResolvedValue(pageOf([]))
  lists.equipment.mockResolvedValue(pageOf([]))
  lists.services.mockResolvedValue(pageOf([]))
  lists.operators.mockResolvedValue(axiosOk([]))
})

afterEach(() => client.clear())

describe('opening my listings', () => {
  it('asks only for the sections that hold listings, and counts them as the server does', async () => {
    await open()

    expect(askedSections()).toEqual(['cars', 'parts'])
    expect(lists.cars).toHaveBeenCalledWith({ page: 1, limit: 20 })
    expect(screen.getByTestId('my-listings-category-all').props.accessibilityLabel).toBe('الكل، 27')
    expect(screen.getByTestId('my-listings-category-cars').props.accessibilityLabel).toBe('سيارات، 26')
    expect(within(screen.getByTestId('my-listings-section-cars')).getByText('26')).toBeTruthy()
    expect(screen.queryByTestId('my-listings-section-buses')).toBeNull()
    await waitFor(() =>
      expect(screen.getByTestId('my-listings-notifications').props.accessibilityLabel).toBe('الإشعارات، 3 غير مقروءة'),
    )
  })

  it('asks for nothing when the account has no listings, and offers to add one', async () => {
    jest.mocked(usersApi.getListingCounts).mockResolvedValue(axiosOk(counts({})))
    await open()

    expect(askedSections()).toEqual([])
    expect(screen.getByTestId('my-listings-empty')).toBeTruthy()
    await press('my-listings-empty-add')
    expect(router.push).toHaveBeenCalledTimes(1)
  })

  it('asks for every section when the numbers cannot be read', async () => {
    jest.mocked(usersApi.getListingCounts).mockRejectedValue(new Error('down'))
    await open()

    expect(askedSections()).toEqual(SECTIONS)
    expect(shows('سيارة أولى')).toBe(true)
    expect(screen.getByTestId('my-listings-category-all').props.accessibilityLabel).toBe('الكل')
  })
})

describe('choosing a section and a filter', () => {
  it('asks again for the sections that hold the chosen status, with it', async () => {
    await open()
    jest.clearAllMocks()

    await press('my-listings-status-SOLD')
    // The row comes back once that answer is in.
    const row = await screen.findByTestId('my-listings-section-cars')
    expect(within(row).getByText('1')).toBeTruthy()
    expect(lists.cars).toHaveBeenCalledWith({ status: 'SOLD', page: 1, limit: 20 })
    expect(askedSections()).toEqual(['cars'])
  })

  it('opens a section from its row, and reads its next page at the end of the list', async () => {
    await open()

    await press('my-listings-section-cars-all')
    // The phone must not scroll the choices out of sight when the list under them is swapped.
    expect(listSpy.props.maintainVisibleContentPosition).toEqual({ disabled: true })
    expect(screen.queryByTestId('my-listings-section-cars')).toBeNull()
    expect(screen.queryByTestId('my-listings-section-parts')).toBeNull()

    await reachEnd()
    await waitFor(() => expect(shows('سيارة ثانية')).toBe(true))
    expect(lists.cars).toHaveBeenCalledWith({ page: 2, limit: 20 })
  })

  it('keeps the list when the next page fails, and asks again only when told', async () => {
    await open()
    await press('my-listings-category-cars')
    lists.cars.mockRejectedValueOnce(new Error('down'))

    await reachEnd()
    await waitFor(() => expect(screen.getByTestId('my-listings-more-failed')).toBeTruthy())
    expect(shows('سيارة أولى')).toBe(true)
    expect(screen.queryByTestId('stale-data-banner')).toBeNull()

    const asked = lists.cars.mock.calls.length
    await reachEnd()
    expect(lists.cars.mock.calls).toHaveLength(asked)

    await press('my-listings-more-failed-retry')
    await waitFor(() => expect(shows('سيارة ثانية')).toBe(true))
  })

  it('offers the deal inside a section that sells or rents, and sends it', async () => {
    await open()
    expect(screen.queryByTestId('my-listings-deal')).toBeNull()

    await press('my-listings-category-cars')
    await press('my-listings-deal-RENTAL')
    await waitFor(() => expect(lists.cars).toHaveBeenCalledWith({ dealType: 'RENTAL', page: 1, limit: 20 }))

    // Another section starts from every deal again, and the services have none.
    await press('my-listings-category-services')
    expect(screen.queryByTestId('my-listings-deal')).toBeNull()
    await press('my-listings-category-cars')
    expect(screen.getByTestId('my-listings-deal-all').props.accessibilityState).toEqual({ selected: true })
  })

  it("matches the status of the operators' card itself, which the server sends whole", async () => {
    jest.mocked(usersApi.getListingCounts).mockResolvedValue(axiosOk(counts({ operators: { ACTIVE: 1, ARCHIVED: 1 } })))
    lists.operators.mockResolvedValue(
      axiosOk([
        { id: 'op-1', title: 'بطاقة نشطة', status: 'ACTIVE' },
        { id: 'op-2', title: 'بطاقة مؤرشفة', status: 'ARCHIVED' },
      ] as never),
    )
    await open()
    expect(screen.getAllByTestId('owner-menu')).toHaveLength(2)

    await press('my-listings-status-ARCHIVED')
    expect(screen.getAllByTestId('owner-menu')).toHaveLength(1)
  })
})

describe('when something fails', () => {
  it('says so in place of the list, and tries again', async () => {
    lists.cars.mockRejectedValue(new Error('down'))
    lists.parts.mockRejectedValue(new Error('down'))
    await open()
    expect(screen.getByTestId('my-listings-error')).toBeTruthy()

    lists.parts.mockResolvedValue(pageOf([ad('فلتر')]))
    await press('my-listings-error-retry')
    await waitFor(() => expect(shows('فلتر')).toBe(true))
  })

  it('keeps what it could read, under a warning that it may be old', async () => {
    lists.parts.mockRejectedValue(new Error('down'))
    await open()

    expect(shows('سيارة أولى')).toBe(true)
    expect(screen.getByTestId('stale-data-banner')).toBeTruthy()
  })

  it('reads the numbers and the shown lists again on a pull, and no other list', async () => {
    await open()
    await press('my-listings-category-cars')
    jest.clearAllMocks()

    await act(async () => listSpy.props.onRefresh?.())
    await waitFor(() => expect(lists.cars).toHaveBeenCalledTimes(1))
    expect(usersApi.getListingCounts).toHaveBeenCalledTimes(1)
    expect(askedSections()).toEqual(['cars'])
  })
})

describe('the cards', () => {
  it('opens the menu of the card that was pressed', async () => {
    const openMenu = jest.spyOn(toastService, 'showActionSheet').mockImplementation(() => undefined)
    await open()
    await press('my-listings-category-parts')
    await press('owner-menu')

    expect(openMenu).toHaveBeenCalledWith(expect.objectContaining({ title: 'فلتر' }))
    expect(screen.queryByTestId('deletion-scheduled-banner')).toBeNull()
    openMenu.mockRestore()
  })

  it('says why the listings are hidden while the account waits to be deleted', async () => {
    useAuthStore.setState({ user: makeAuthUser({ id: 'owner-1', deletionScheduledAt: '2026-12-27T00:00:00.000Z' }) })
    await open()
    await press('my-listings-category-cars')

    expect(screen.getByTestId('deletion-scheduled-banner')).toBeTruthy()
    expect(screen.getByText('مخفي مؤقتًا', HIDDEN)).toBeTruthy()
  })
})
