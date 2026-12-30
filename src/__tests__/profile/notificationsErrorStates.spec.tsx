import React from 'react'
import { waitFor } from '@testing-library/react-native'
import { renderHook } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useNotifications } from '../../hooks/useProfile'
import { notificationsApi } from '../../api/notifications'

jest.setTimeout(30000)

jest.mock('../../api/notifications', () => ({
  notificationsApi: {
    getAll: jest.fn(),
  },
}))

function createWrapper(customClient?: QueryClient) {
  const queryClient =
    customClient ??
    new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: Infinity,
        },
      },
    })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useNotifications envelope handling (R7-1)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('parses { items, meta }, legacy { data }, plain array, and throws on corrupt envelope', async () => {
    ;(notificationsApi.getAll as jest.Mock).mockResolvedValueOnce({
      data: {
        items: [{ id: 'notif-1', title: 'إشعار جديد', type: 'system', isRead: false, createdAt: new Date().toISOString() }],
        meta: { total: 10, page: 1, limit: 15, totalPages: 2 },
      },
    })

    const hook1 = await renderHook(() => useNotifications('all'), { wrapper: createWrapper() })
    await waitFor(() => {
      expect(hook1.result.current.isSuccess).toBe(true)
    })
    expect(hook1.result.current.data?.pages?.[0]?.items?.[0]?.id).toBe('notif-1')

    ;(notificationsApi.getAll as jest.Mock).mockResolvedValueOnce({
      data: {
        data: [{ id: 'notif-2', title: 'إشعار 2', type: 'system', isRead: true, createdAt: new Date().toISOString() }],
      },
    })
    const hook2 = await renderHook(() => useNotifications('all'), { wrapper: createWrapper() })
    await waitFor(() => {
      expect(hook2.result.current.isSuccess).toBe(true)
    })
    expect(hook2.result.current.data?.pages?.[0]?.items?.[0]?.id).toBe('notif-2')

    ;(notificationsApi.getAll as jest.Mock).mockResolvedValueOnce({
      data: [{ id: 'notif-3', title: 'إشعار 3', type: 'system', isRead: false, createdAt: new Date().toISOString() }],
    })
    const hook3 = await renderHook(() => useNotifications('all'), { wrapper: createWrapper() })
    await waitFor(() => {
      expect(hook3.result.current.isSuccess).toBe(true)
    })
    expect(hook3.result.current.data?.pages?.[0]?.items?.[0]?.id).toBe('notif-3')

    ;(notificationsApi.getAll as jest.Mock).mockResolvedValueOnce({
      data: { corruptContract: true },
    })
    const hook4 = await renderHook(() => useNotifications('all'), { wrapper: createWrapper() })
    await waitFor(() => {
      expect(hook4.result.current.isError).toBe(true)
    })
  })
})
