import React from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import BlockedUsersScreen from '../blocked-users'
import { moderationApi } from '../../../src/api/moderation'
import { toastService } from '../../../src/store/toastStore'

jest.setTimeout(15000)

const mockBack = jest.fn()

jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    push: jest.fn(),
  },
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: (props: { name: string }) => React.createElement(Text, null, props.name),
  }
})

jest.mock('expo-image', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    Image: (props: Record<string, unknown>) => React.createElement(View, props),
  }
})

jest.mock('../../../src/components/ui/GlassNavBar', () => ({
  GlassNavBar: () => null,
}))

jest.mock('../../../src/components/ui/SkeletonCard', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    SkeletonCard: () => React.createElement(View, { testID: 'mock-skeleton' }),
  }
})

jest.mock('../../../src/api/moderation', () => ({
  moderationApi: {
    getBlockedUsers: jest.fn(),
    unblockUser: jest.fn(),
  },
}))

jest.mock('../../../src/store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn(),
  },
}))

const mockedGetBlockedUsers = jest.mocked(moderationApi.getBlockedUsers)
const mockedUnblockUser = jest.mocked(moderationApi.unblockUser)
const mockedConfirm = jest.mocked(toastService.confirm)

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('D-411 BlockedUsersScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(async () => {
    await cleanup()
  })

  it('renders empty state when user has no blocked accounts', async () => {
    mockedGetBlockedUsers.mockResolvedValueOnce({
      data: {
        items: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      },
    } as never)

    const view = await renderWithQuery(<BlockedUsersScreen />)
    await waitFor(() => {
      expect(view.getByTestId('blocked-users-empty')).toBeTruthy()
    })
    expect(view.getByText('لا يوجد مستخدمون محظورون')).toBeTruthy()
  })

  it('renders error state and retries when retry is pressed', async () => {
    mockedGetBlockedUsers.mockRejectedValueOnce(new Error('Network Error'))

    const view = await renderWithQuery(<BlockedUsersScreen />)
    await waitFor(() => {
      expect(view.getByTestId('blocked-users-error')).toBeTruthy()
    })

    mockedGetBlockedUsers.mockResolvedValueOnce({
      data: {
        items: [
          { id: 'u-1', displayName: 'أحمد العماني', avatarUrl: null, createdAt: '2026-12-01T10:00:00.000Z' },
        ],
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      },
    } as never)

    fireEvent.press(view.getByText('إعادة المحاولة'))

    await waitFor(() => {
      expect(view.getByTestId('blocked-user-row-u-1')).toBeTruthy()
    })
    expect(view.getByText('أحمد العماني')).toBeTruthy()
  })

  it('renders blocked user list and asks confirmation before calling unblockUser', async () => {
    mockedGetBlockedUsers.mockResolvedValue({
      data: {
        items: [
          {
            id: 'u-2',
            displayName: 'سالم البلوشي',
            avatarUrl: 'https://cdn.example.com/u2.jpg',
            createdAt: '2026-12-01T10:00:00.000Z',
          },
        ],
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      },
    } as never)
    mockedUnblockUser.mockResolvedValueOnce({ data: { unblocked: true } } as never)

    const view = await renderWithQuery(<BlockedUsersScreen />)
    await waitFor(() => {
      expect(view.getByTestId('blocked-user-row-u-2')).toBeTruthy()
    })

    fireEvent.press(view.getByTestId('unblock-user-btn-u-2'))
    expect(mockedConfirm).toHaveBeenCalledTimes(1)
    expect(mockedUnblockUser).not.toHaveBeenCalled()

    const confirmCall = mockedConfirm.mock.calls[0][0]
    await confirmCall.onConfirm()

    expect(mockedUnblockUser).toHaveBeenCalledWith('u-2')
    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'success',
      title: 'تم إلغاء الحظر بنجاح',
    })
  })
})
