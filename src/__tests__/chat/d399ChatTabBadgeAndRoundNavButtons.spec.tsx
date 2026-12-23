import React from 'react'
import fs from 'fs'
import path from 'path'
import { StyleSheet } from 'react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, renderHook, waitFor } from '@testing-library/react-native'
import { computeChatUnreadTotal, useChatRooms, useChatTabUnreadCount } from '../../hooks/useChat'
import { chatApi } from '../../api/chat'
import { GlassNavBar } from '../../components/ui/GlassNavBar'
import type { ChatRoom } from '../../types/listing.types'

jest.mock('../../api/chat', () => ({
  chatApi: {
    getRooms: jest.fn(),
  },
}))

function makeRoom(overrides: Partial<ChatRoom>): ChatRoom {
  return {
    id: 'r1',
    entityType: 'CAR',
    entityId: 'c1',
    participants: [],
    unreadCount: 0,
    updatedAt: new Date().toISOString(),
    archived: false,
    ...overrides,
  }
}

describe('D-399 — Chat Tab Badge & Round Nav Buttons', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('1. computeChatUnreadTotal excludes archived rooms and sums non-archived unread counts', () => {
    expect(computeChatUnreadTotal([])).toBe(0)
    expect(computeChatUnreadTotal([makeRoom({ id: 'a1', archived: true, unreadCount: 12 })])).toBe(0)
    expect(
      computeChatUnreadTotal([
        makeRoom({ id: 'r1', archived: false, unreadCount: 2 }),
        makeRoom({ id: 'r2', archived: false, unreadCount: 1 }),
        makeRoom({ id: 'a1', archived: true, unreadCount: 9 }),
      ])
    ).toBe(3)
  })

  it('2. useChatTabUnreadCount shares the single chat-rooms query (only 1 request)', async () => {
    ;(chatApi.getRooms as jest.Mock).mockResolvedValue({
      data: [makeRoom({ id: 'r1', unreadCount: 3 }), makeRoom({ id: 'a1', archived: true, unreadCount: 5 })],
    })
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    )

    const { result } = await renderHook(
      () => ({
        rooms: useChatRooms(),
        unread: useChatTabUnreadCount(true),
      }),
      { wrapper }
    )

    await waitFor(() => expect(result.current.unread).toBe(3))
    expect(chatApi.getRooms).toHaveBeenCalledTimes(1)
  })

  it('3. GlassNavBar keeps rounded (12) buttons; the chat room uses the brand bar with round glass buttons', async () => {
    const defaultView = await render(
      <GlassNavBar
        title="إضافة سيارة"
        paddingTop={20}
        onBackPress={jest.fn()}
        actions={[{ icon: 'ellipsis-vertical', onPress: jest.fn(), accessibilityLabel: 'خيارات', testID: 'act-btn' }]}
      />
    )
    const defaultBack = StyleSheet.flatten(defaultView.getByTestId('glass-nav-bar-back-btn').props.style)
    const defaultAction = StyleSheet.flatten(defaultView.getByTestId('act-btn').props.style)
    expect(defaultBack.borderRadius).toBe(12)
    expect(defaultAction.borderRadius).toBe(12)
    expect(StyleSheet.flatten(defaultView.getByTestId('glass-nav-bar-back-glass-backing').props.style).borderRadius).toBe(12)

    const repoRoot = path.resolve(__dirname, '..', '..', '..')
    const chatRoomSrc = fs.readFileSync(path.join(repoRoot, 'app', 'chat', '[id].tsx'), 'utf8')
    expect(chatRoomSrc).toContain('<BrandBar')
    expect(chatRoomSrc).toContain('<BrandHeaderButton')
    expect(chatRoomSrc).not.toContain('GlassNavBar')
  })
})
