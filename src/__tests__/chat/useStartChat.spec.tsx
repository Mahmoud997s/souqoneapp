/**
 * useStartChat is the one start-chat path for listing and profile entities.
 * It opens the room with the other person's name, keeps the chat list cache in step,
 * and turns errors into the same Arabic messages and side effects as before.
 */
import React from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { act, fireEvent, render, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useStartChat } from '../../hooks/useStartChat'
import { chatApi } from '../../api/chat'
import { useAuthStore } from '../../store/authStore'
import { useTermsGateStore } from '../../store/termsGateStore'
import { toastService } from '../../store/toastStore'
import type { User } from '../../types/auth.types'
import type { ChatRoom } from '../../types/listing.types'

const mockPush = jest.fn()
const mockRouter = { push: mockPush }
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }))
jest.mock('../../api/chat', () => ({ chatApi: { createRoom: jest.fn() } }))

let lastResult: string | null | undefined

let harnessToastErrors: boolean | undefined

function Harness() {
  const { startChat } = useStartChat(
    'BUS_LISTING',
    'bus-9',
    harnessToastErrors === undefined ? undefined : { toastErrors: harnessToastErrors },
  )
  return (
    <View>
      <TouchableOpacity
        testID="start"
        onPress={async () => {
          lastResult = await startChat()
        }}
      >
        <Text>start</Text>
      </TouchableOpacity>
    </View>
  )
}

async function pressStart(client?: QueryClient) {
  const tree = client ? (
    <QueryClientProvider client={client}>
      <Harness />
    </QueryClientProvider>
  ) : (
    <Harness />
  )
  const { getByTestId } = await render(tree)
  await act(async () => {
    await fireEvent.press(getByTestId('start'))
  })
  await waitFor(() => expect(lastResult).not.toBeUndefined())
}

const me = { id: 'me-1', displayName: 'Me' }
const seller = { id: 'seller-1', displayName: 'Seller Name', avatarUrl: 'https://img/seller.png' }

describe('useStartChat', () => {
  let toastSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    lastResult = undefined
    harnessToastErrors = undefined
    useAuthStore.setState({ isLoggedIn: true, user: { id: me.id } as User })
    useTermsGateStore.getState().reset()
    toastSpy = jest.spyOn(toastService, 'show').mockImplementation(() => undefined as never)
  })

  afterEach(() => {
    toastSpy.mockRestore()
  })

  it('creates the room for the entity and opens it with the other person', async () => {
    jest.mocked(chatApi.createRoom).mockResolvedValue({
      data: { id: 'room-7', participants: [me, seller] },
    } as never)
    await pressStart()
    expect(chatApi.createRoom).toHaveBeenCalledWith({ entityType: 'BUS_LISTING', entityId: 'bus-9' })
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/chat/[id]',
      params: { id: 'room-7', otherUserName: 'Seller Name', otherUserAvatar: 'https://img/seller.png' },
    })
    expect(lastResult).toBeNull()
  })

  it('opens the room by its path when the other person has no name or avatar', async () => {
    jest.mocked(chatApi.createRoom).mockResolvedValue({
      data: { id: 'room-8', participants: [me, { id: 'x-1' }] },
    } as never)
    await pressStart()
    expect(mockPush).toHaveBeenCalledTimes(1)
    expect(mockPush.mock.calls[0][0]).not.toHaveProperty('pathname', '/chat/[id]')
    expect(JSON.stringify(mockPush.mock.calls[0][0])).toContain('room-8')
  })

  it('puts the new room at the top of the chat list cache', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData<ChatRoom[]>(['chat-rooms'], [{ id: 'old-room' } as ChatRoom])
    jest.mocked(chatApi.createRoom).mockResolvedValue({
      data: { id: 'room-9', participants: [me, seller] },
    } as never)
    await pressStart(client)
    const rooms = client.getQueryData<ChatRoom[]>(['chat-rooms'])
    expect(rooms?.map((r) => r.id)).toEqual(['room-9', 'old-room'])
    client.clear()
  })

  it('does nothing visible when the server returns no room id', async () => {
    jest.mocked(chatApi.createRoom).mockResolvedValue({ data: {} } as never)
    await pressStart()
    expect(mockPush).not.toHaveBeenCalled()
    expect(lastResult).toBeNull()
  })

  it('opens the terms gate and returns the terms message on a terms error', async () => {
    jest.mocked(chatApi.createRoom).mockRejectedValue({
      response: { status: 403, data: { statusCode: 403, code: 'TERMS_NOT_ACCEPTED', message: 'x' } },
    })
    await pressStart()
    expect(useTermsGateStore.getState().visible).toBe(true)
    expect(toastSpy).not.toHaveBeenCalled()
    expect(mockPush).not.toHaveBeenCalled()
    expect(typeof lastResult).toBe('string')
  })

  it('shows a toast and returns the blocked message on a blocked-user error', async () => {
    jest.mocked(chatApi.createRoom).mockRejectedValue({
      response: { status: 403, data: { code: 'USER_BLOCKED', message: 'blocked' } },
    })
    await pressStart()
    expect(toastSpy).toHaveBeenCalledWith({ kind: 'error', title: lastResult })
    expect(useTermsGateStore.getState().visible).toBe(false)
  })

  it('returns the backend message for any other error, with no toast', async () => {
    jest.mocked(chatApi.createRoom).mockRejectedValue({
      response: { status: 400, data: { message: 'الإعلان غير متاح' } },
    })
    await pressStart()
    expect(lastResult).toBe('الإعلان غير متاح')
    expect(toastSpy).not.toHaveBeenCalled()
  })

  describe('toastErrors (cards have no error area of their own)', () => {
    it('toasts any other error too, with the same message it returns', async () => {
      harnessToastErrors = true
      jest.mocked(chatApi.createRoom).mockRejectedValue({
        response: { status: 400, data: { message: 'الإعلان غير متاح' } },
      })
      await pressStart()
      expect(lastResult).toBe('الإعلان غير متاح')
      expect(toastSpy).toHaveBeenCalledTimes(1)
      expect(toastSpy).toHaveBeenCalledWith({ kind: 'error', title: 'الإعلان غير متاح' })
    })

    it('still opens the terms gate on a terms error, with no toast', async () => {
      harnessToastErrors = true
      jest.mocked(chatApi.createRoom).mockRejectedValue({
        response: { status: 403, data: { code: 'TERMS_NOT_ACCEPTED', message: 'terms' } },
      })
      await pressStart()
      expect(useTermsGateStore.getState().visible).toBe(true)
      expect(toastSpy).not.toHaveBeenCalled()
    })

    it('toasts a blocked-user error once, not twice', async () => {
      harnessToastErrors = true
      jest.mocked(chatApi.createRoom).mockRejectedValue({
        response: { status: 403, data: { code: 'USER_BLOCKED', message: 'blocked' } },
      })
      await pressStart()
      expect(toastSpy).toHaveBeenCalledTimes(1)
    })

    it('false keeps the old behaviour: no toast for other errors', async () => {
      harnessToastErrors = false
      jest.mocked(chatApi.createRoom).mockRejectedValue({
        response: { status: 400, data: { message: 'الإعلان غير متاح' } },
      })
      await pressStart()
      expect(toastSpy).not.toHaveBeenCalled()
    })
  })
})
