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
import { USER_BLOCKED_MESSAGE_AR } from '../../utils/moderationErrors'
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

let settled = false

function Harness() {
  const { startChat } = useStartChat('BUS_LISTING', 'bus-9')
  return (
    <View>
      <TouchableOpacity
        testID="start"
        onPress={async () => {
          await startChat()
          settled = true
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
  await waitFor(() => expect(settled).toBe(true))
}

const me = { id: 'me-1', displayName: 'Me' }
const seller = { id: 'seller-1', displayName: 'Seller Name', avatarUrl: 'https://img/seller.png' }

describe('useStartChat', () => {
  let toastSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    settled = false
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

  it('says so when the server returns no room id', async () => {
    jest.mocked(chatApi.createRoom).mockResolvedValue({ data: {} } as never)
    await pressStart()
    expect(mockPush).not.toHaveBeenCalled()
    expect(toastSpy).toHaveBeenCalledWith({ kind: 'error', title: 'تعذر فتح المحادثة، أعد المحاولة' })
  })

  it('never shows an error’s own English words', async () => {
    jest.mocked(chatApi.createRoom).mockRejectedValue(new Error('Request failed with status code 500'))
    await pressStart()
    expect(toastSpy).toHaveBeenCalledWith({ kind: 'error', title: 'تعذر فتح المحادثة' })
  })

  it('opens the terms gate on a terms error, with no toast', async () => {
    jest.mocked(chatApi.createRoom).mockRejectedValue({
      response: { status: 403, data: { statusCode: 403, code: 'TERMS_NOT_ACCEPTED', message: 'x' } },
    })
    await pressStart()
    expect(useTermsGateStore.getState().visible).toBe(true)
    expect(toastSpy).not.toHaveBeenCalled()
    expect(mockPush).not.toHaveBeenCalled()
  })

  it.each([
    ['the server’s words', { status: 400, data: { message: 'الإعلان غير متاح' } }, 'الإعلان غير متاح'],
    ['its own words when the server gives none', { status: 500, data: {} }, 'تعذر فتح المحادثة'],
  ])('says a failure once, in %s', async (_which, response, title) => {
    jest.mocked(chatApi.createRoom).mockRejectedValue({ response })
    await pressStart()
    expect(toastSpy).toHaveBeenCalledTimes(1)
    expect(toastSpy).toHaveBeenCalledWith({ kind: 'error', title })
    expect(useTermsGateStore.getState().visible).toBe(false)
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('says why a blocked user cannot chat', async () => {
    jest.mocked(chatApi.createRoom).mockRejectedValue({
      response: { status: 403, data: { code: 'USER_BLOCKED', message: 'blocked' } },
    })
    await pressStart()
    expect(toastSpy).toHaveBeenCalledTimes(1)
    expect(toastSpy).toHaveBeenCalledWith({ kind: 'error', title: USER_BLOCKED_MESSAGE_AR })
    expect(useTermsGateStore.getState().visible).toBe(false)
  })
})
