import React from 'react'
import { StyleSheet } from 'react-native'
import { AxiosError } from 'axios'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import NotificationsRoute from '../../../app/profile/notifications'
import { notificationsApi } from '../../api/notifications'
import { Colors } from '../../constants/colors'
import * as notificationLookModule from '../../features/notifications/model/notificationLook'
import { cleanNotificationTitle, notificationLook } from '../../features/notifications/model/notificationLook'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import { axiosOk, makeAuthUser } from '../helpers/typedFixtures'

jest.mock('expo-router', () =>
  require('../helpers/mockExpoRouter').createExpoRouterMock({
    useRouter: () => jest.requireMock('expo-router').router,
  }),
)
jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
  notificationAsync: jest.fn(),
  impactAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('../../api/notifications', () => ({
  notificationsApi: {
    getAll: jest.fn(),
    getUnreadCount: jest.fn(),
    readAll: jest.fn(),
    markRead: jest.fn(),
    deleteOne: jest.fn(),
  },
}))

const getAll = jest.mocked(notificationsApi.getAll)

const note = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  type: 'SYSTEM',
  title: `إشعار ${id}`,
  body: `تفاصيل ${id}`,
  isRead: false,
  createdAt: new Date().toISOString(),
  ...over,
})

const pageOf = (items: object[], page = 1, totalPages = 1) =>
  axiosOk({ items, meta: { page, limit: 15, total: items.length, totalPages } }) as never

let client: QueryClient

async function open() {
  await render(
    <QueryClientProvider client={client}>
      <NotificationsRoute />
    </QueryClientProvider>,
  )
  await waitFor(() => expect(screen.queryByTestId('notification-skeleton', { includeHiddenElements: true })).toBeNull())
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID))
const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style)

/**
 * The reader reaches the foot of the list. A phone tells a list its height and where it is scrolled to;
 * the list then works out in a later batch which rows that covers, and only then can it see its end.
 */
async function scrollToEnd() {
  const list = screen.getByTestId('notifications-list')
  await fireEvent.scroll(list, {
    nativeEvent: {
      contentOffset: { x: 0, y: 300 },
      contentSize: { width: 390, height: 1000 },
      layoutMeasurement: { width: 390, height: 700 },
    },
  })
  await fireEvent(list, 'contentSizeChange', 390, 999)
  await act(() => new Promise((done) => setTimeout(done, 200)))
  await fireEvent(list, 'contentSizeChange', 390, 1000)
}

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  useAuthStore.setState({ isLoggedIn: true, user: makeAuthUser({ id: 'viewer-1' }) })
  jest.mocked(notificationsApi.getUnreadCount).mockResolvedValue(axiosOk({ count: 0 }))
  jest.mocked(notificationsApi.markRead).mockResolvedValue(axiosOk({}) as never)
  jest.mocked(notificationsApi.readAll).mockResolvedValue(axiosOk({}) as never)
  jest.mocked(notificationsApi.deleteOne).mockResolvedValue(axiosOk({}) as never)
  getAll.mockResolvedValue(pageOf([]))
})

afterEach(() => client.clear())

describe('the look of a notification', () => {
  it.each([
    ['LISTING_CREATED', 'add-circle-outline', 'primary'],
    ['LISTING_UPDATED', 'refresh-circle-outline', 'primary'],
    ['LISTING_SOLD', 'bag-check-outline', 'primary'],
    ['LISTING_DELETED', 'trash-outline', 'error'],
    ['LISTING_STATUS_CHANGED', 'swap-horizontal-outline', 'primary'],
    ['LISTING_FAVORITED', 'heart-outline', 'primary'],
    ['PRICE_DROP', 'pricetag-outline', 'primary'],
    ['MESSAGE', 'chatbubble-ellipses-outline', 'primary'],
    ['message', 'chatbubble-ellipses-outline', 'primary'],
    ['PAYMENT_SUCCESS', 'card-outline', 'primary'],
    ['SUBSCRIPTION_ACTIVATED', 'card-outline', 'primary'],
    ['REVIEW_RECEIVED', 'star-outline', 'primary'],
    ['REVIEW_REMINDER', 'star-outline', 'primary'],
    ['OPERATOR_DELETION_APPROVED', 'checkmark-circle-outline', 'primary'],
    ['OPERATOR_DELETION_REJECTED', 'close-circle-outline', 'error'],
    ['SYSTEM', 'notifications-outline', 'primary'],
    ['UNKNOWN_FUTURE_TYPE', 'notifications-outline', 'primary'],
    ['listing', 'megaphone-outline', 'primary'],
    ['payment', 'card-outline', 'primary'],
    ['approval', 'checkmark-circle-outline', 'primary'],
    ['warning', 'warning-outline', 'error'],
  ])('%s has its icon and tone', (type, icon, tone) => {
    expect(notificationLook(type)).toEqual({ icon, tone })
  })

  it('drops the server’s check mark from a title, keeping every word', () => {
    expect(cleanNotificationTitle('تم نشر سيارة - تويوتا كامري بنجاح ✅')).toBe('تم نشر سيارة - تويوتا كامري بنجاح')
    expect(cleanNotificationTitle('تم ✅  تحديث الإعلان')).toBe('تم تحديث الإعلان')
    expect(cleanNotificationTitle(undefined)).toBe('')
  })
})

describe('the notifications page', () => {
  it('shows each notification under its day, the unread one marked', async () => {
    getAll.mockResolvedValue(
      pageOf([
        note('new', { title: 'تم نشر الإعلان ✅' }),
        note('seen', { isRead: true, createdAt: new Date(Date.now() - 86_400_000).toISOString() }),
      ]),
    )
    await open()

    expect(screen.getByText('اليوم')).toBeTruthy()
    expect(screen.getByText('أمس')).toBeTruthy()
    expect(screen.getByText('تم نشر الإعلان')).toBeTruthy()
    expect(screen.getByTestId('notification-time-new')).toHaveTextContent('الآن')
    expect(screen.getByTestId('notification-unread-dot-new')).toBeTruthy()
    expect(screen.queryByTestId('notification-unread-dot-seen')).toBeNull()
    expect(styleOf('notification-card-new').backgroundColor).toBe(Colors.unreadSurface)
    expect(styleOf('notification-card-seen').backgroundColor).toBe(Colors.white)
  })

  it('with nothing to show offers the listings, on the search page', async () => {
    await open()

    expect(screen.getByText('لا توجد إشعارات حالياً')).toBeTruthy()
    expect(screen.queryByTestId('notifications-mark-all-read')).toBeNull()
    await press('notifications-empty-browse')
    expect(router.push).toHaveBeenCalledWith('/(tabs)/search')
  })

  it.each([
    ['unread', { filter: 'unread' }],
    ['messages', { type: 'MESSAGE' }],
    [
      'listings',
      {
        type: 'LISTING_CREATED,LISTING_UPDATED,LISTING_SOLD,LISTING_DELETED,LISTING_STATUS_CHANGED,LISTING_FAVORITED,PRICE_DROP,FEATURED_EXPIRED',
      },
    ],
    ['approvals', { type: 'OPERATOR_DELETION_APPROVED,OPERATOR_DELETION_REJECTED' }],
    ['alerts', { type: 'REVIEW_RECEIVED,REVIEW_REMINDER' }],
    ['system', { type: 'SYSTEM' }],
  ])('asks the server for the %s ones only', async (key, query) => {
    await open()
    expect(getAll).toHaveBeenLastCalledWith({ page: 1, limit: 15 })

    await press(`notifications-filter-${key}`)

    await waitFor(() => expect(getAll).toHaveBeenLastCalledWith({ page: 1, limit: 15, ...query }))
  })

  it('reads the next page when the reader nears the end, and offers it again when it fails', async () => {
    getAll.mockImplementation((params) =>
      params?.page === 1
        ? Promise.resolve(pageOf([note('first')], 1, 2))
        : Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK')),
    )
    await open()

    await scrollToEnd()
    await screen.findByTestId('notifications-more-failed')
    expect(screen.getByText('إشعار first')).toBeTruthy()

    getAll.mockResolvedValue(pageOf([note('second')], 2, 2))
    await press('notifications-more-failed-retry')

    expect(await screen.findByText('إشعار second')).toBeTruthy()
    expect(getAll).toHaveBeenLastCalledWith({ page: 2, limit: 15 })
  })

  it('says why nothing loaded, hides the filters and tries again', async () => {
    getAll.mockRejectedValueOnce(new AxiosError('Network Error', 'ERR_NETWORK'))
    await open()

    expect(await screen.findByTestId('notifications-error')).toBeTruthy()
    expect(screen.queryByTestId('notifications-filter')).toBeNull()

    getAll.mockResolvedValue(pageOf([note('back')]))
    await press('notifications-error-retry')

    expect(await screen.findByText('إشعار back')).toBeTruthy()
    expect(screen.getByTestId('notifications-filter')).toBeTruthy()
  })

  it('opens what a notification is about and marks it read', async () => {
    getAll.mockResolvedValue(pageOf([note('op', { data: { entityType: 'OPERATOR_LISTING', entityId: 'op-42' } })]))
    await open()

    await press('notification-card-op')

    expect(router.push).toHaveBeenCalledWith({ pathname: '/equipment/operators/[id]', params: { id: 'op-42' } })
    await waitFor(() => expect(notificationsApi.markRead).toHaveBeenCalledWith('op'))
  })

  it('does not mark a read one again', async () => {
    getAll.mockResolvedValue(pageOf([note('seen', { isRead: true })]))
    await open()

    await press('notification-card-seen')

    expect(notificationsApi.markRead).not.toHaveBeenCalled()
  })

  it('deletes from the swipe, at once', async () => {
    getAll.mockResolvedValueOnce(pageOf([note('gone'), note('stays')]))
    getAll.mockResolvedValue(pageOf([note('stays')]))
    await open()

    await press('notification-delete-gone')

    await waitFor(() => expect(screen.queryByText('إشعار gone')).toBeNull())
    expect(notificationsApi.deleteOne).toHaveBeenCalledWith('gone')
    expect(screen.getByText('إشعار stays')).toBeTruthy()
  })

  it('puts a notification back when the server would not delete it', async () => {
    const toast = jest.spyOn(toastService, 'show')
    getAll.mockResolvedValue(pageOf([note('kept')]))
    jest.mocked(notificationsApi.deleteOne).mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))
    await open()

    await press('notification-delete-kept')

    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' })))
    expect(await screen.findByText('إشعار kept')).toBeTruthy()
  })

  it('marks every one read, then drops the button', async () => {
    getAll.mockResolvedValueOnce(pageOf([note('a'), note('b')]))
    getAll.mockResolvedValue(pageOf([note('a', { isRead: true }), note('b', { isRead: true })]))
    await open()

    await press('notifications-mark-all-read')

    await waitFor(() => expect(screen.queryByTestId('notification-unread-dot-a')).toBeNull())
    expect(notificationsApi.readAll).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('notifications-mark-all-read')).toBeNull()
  })

  it('offers to mark all read for unread ones that are not on the screen', async () => {
    jest.mocked(notificationsApi.getUnreadCount).mockResolvedValue(axiosOk({ count: 3 }))
    getAll.mockResolvedValue(pageOf([note('seen', { isRead: true })]))
    await open()

    expect(await screen.findByTestId('notifications-mark-all-read')).toBeTruthy()
  })

  it('draws again only the card that changed', async () => {
    getAll.mockResolvedValueOnce(pageOf([note('one', { type: 'MESSAGE' }), note('two', { type: 'PRICE_DROP' })]))
    getAll.mockReturnValue(new Promise(() => {}))
    jest.mocked(notificationsApi.markRead).mockReturnValue(new Promise(() => {}))
    await open()
    const drawn = jest.spyOn(notificationLookModule, 'notificationLook')

    await press('notification-card-one')
    await waitFor(() => expect(screen.queryByTestId('notification-unread-dot-one')).toBeNull())

    expect(drawn.mock.calls.map(([type]) => type)).toEqual(['MESSAGE'])
    drawn.mockRestore()
  })

  it('keeps what it has and says so when a fresh read fails', async () => {
    getAll.mockResolvedValueOnce(pageOf([note('old')]))
    await open()
    getAll.mockRejectedValue(new AxiosError('Server Error', 'ERR_BAD_RESPONSE'))

    await act(async () => {
      await client.refetchQueries({ queryKey: ['notifications'] })
    })

    expect(await screen.findByTestId('stale-data-banner')).toBeTruthy()
    expect(screen.getByText('إشعار old')).toBeTruthy()
  })
})
