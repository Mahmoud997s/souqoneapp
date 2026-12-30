import React from 'react'
import { AxiosError } from 'axios'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import BlockedUsersRoute from '../blocked-users'
import { moderationApi } from '../../../src/api/moderation'
import { toastService } from '../../../src/store/toastStore'
import { scrollToListEnd } from '../../../src/__tests__/helpers/scrollToListEnd'
import { axiosOk } from '../../../src/__tests__/helpers/typedFixtures'

jest.mock('expo-router', () =>
  require('../../../src/__tests__/helpers/mockExpoRouter').createExpoRouterMock({
    useRouter: () => jest.requireMock('expo-router').router,
  }),
)
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('../../../src/api/moderation', () => ({
  moderationApi: { getBlockedUsers: jest.fn(), unblockUser: jest.fn() },
}))
jest.mock('../../../src/store/toastStore', () => ({ toastService: { show: jest.fn(), confirm: jest.fn() } }))

const getBlocked = jest.mocked(moderationApi.getBlockedUsers)
const unblock = jest.mocked(moderationApi.unblockUser)
const confirm = jest.mocked(toastService.confirm)

const user = (id: string, displayName: string) => ({ id, displayName, avatarUrl: null, createdAt: '2026-12-01T10:00:00.000Z' })
const pageOf = (items: object[], page = 1, totalPages = 1) =>
  axiosOk({ items, meta: { total: items.length, page, limit: 20, totalPages } }) as never

let client: QueryClient

async function open() {
  await render(
    <QueryClientProvider client={client}>
      <BlockedUsersRoute />
    </QueryClientProvider>,
  )
  await waitFor(() => expect(screen.queryByTestId('blocked-users-loading', { includeHiddenElements: true })).toBeNull())
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID))
/** The reader agrees in the box that asked. */
const agree = () => act(async () => void confirm.mock.lastCall?.[0].onConfirm())

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  getBlocked.mockResolvedValue(pageOf([user('u-1', 'أحمد العماني'), user('u-2', 'سالم البلوشي')]))
})

afterEach(() => client.clear())

describe('the blocked accounts page', () => {
  it('says so when no account is blocked', async () => {
    getBlocked.mockResolvedValue(pageOf([]))
    await open()

    expect(screen.getByTestId('blocked-users-empty')).toBeTruthy()
    expect(screen.getByText('لا يوجد مستخدمون محظورون')).toBeTruthy()
  })

  it('says why nothing loaded and tries again', async () => {
    getBlocked.mockRejectedValueOnce(new AxiosError('Network Error', 'ERR_NETWORK'))
    await open()
    expect(await screen.findByTestId('blocked-users-error')).toBeTruthy()

    await press('blocked-users-error-retry')

    expect(await screen.findByText('أحمد العماني')).toBeTruthy()
  })

  it('unblocks only after the reader agrees, and says it did', async () => {
    unblock.mockResolvedValue(axiosOk({ unblocked: true }) as never)
    await open()

    await press('unblock-user-btn-u-2')
    expect(unblock).not.toHaveBeenCalled()
    await agree()

    await waitFor(() => expect(toastService.show).toHaveBeenCalledWith({ kind: 'success', title: 'تم إلغاء الحظر بنجاح' }))
    expect(unblock).toHaveBeenCalledWith('u-2')
  })

  it('says when the server would not unblock', async () => {
    unblock.mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))
    await open()

    await press('unblock-user-btn-u-1')
    await agree()

    await waitFor(() => expect(toastService.show).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error' })))
    expect(screen.getByText('أحمد العماني')).toBeTruthy()
  })

  it('works on one account at a time', async () => {
    unblock.mockReturnValue(new Promise(() => {}))
    await open()

    await press('unblock-user-btn-u-1')
    await agree()
    await press('unblock-user-btn-u-2')

    expect(screen.getByTestId('unblock-user-btn-u-1').props.accessibilityState).toEqual({ busy: true, disabled: true })
    expect(screen.getByTestId('unblock-user-btn-u-2').props.accessibilityState).toEqual({ busy: false, disabled: false })
    expect(confirm).toHaveBeenCalledTimes(1)
  })

  it('reads the next page when the reader nears the end, and offers it again when it fails', async () => {
    getBlocked.mockImplementation((params) =>
      params?.page === 1
        ? Promise.resolve(pageOf([user('u-1', 'أحمد العماني')], 1, 2))
        : Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK')),
    )
    await open()

    await scrollToListEnd('blocked-users-list')
    await screen.findByTestId('blocked-users-more-failed')

    getBlocked.mockResolvedValue(pageOf([user('u-3', 'ناصر الحارثي')], 2, 2))
    await press('blocked-users-more-failed-retry')

    expect(await screen.findByText('ناصر الحارثي')).toBeTruthy()
  })
})
