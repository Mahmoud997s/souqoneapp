import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { ChatItemCard } from '../../components/chat/ChatItemCard'
import type { ChatRoom } from '../../types/listing.types'
import {
  parseMessageText,
  getMessagePreviewText,
  getMessageDisplayText,
  sanitizeReplyQuote,
} from '../../utils/chatReplyText'
import { getReplyQuoteForMessage } from '../../utils/chatMessageType'
import { mapListingToCard, mapServiceToCard } from '../../utils/mappers'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'Light', Medium: 'Medium' },
}))

const roomWith = (content: string, type = 'TEXT'): ChatRoom =>
  ({
    id: 'room-1',
    entityType: 'CAR',
    entityId: 'car-1',
    archived: false,
    unreadCount: 0,
    updatedAt: new Date().toISOString(),
    participants: [
      { id: 'user-1', username: 'me', displayName: 'أنا' },
      { id: 'user-2', username: 'kuky', displayName: 'Kuky Hussein' },
    ],
    listing: { id: 'car-1', title: 'تويوتا', price: 9500, userId: 'user-2' },
    lastMessage: {
      id: 'm1',
      senderId: 'user-2',
      content,
      createdAt: new Date().toISOString(),
      type,
    },
  }) as ChatRoom

const SHAPES = {
  simple: '[REPLY|m1|Kuky Hussein|مرحبا]\nهاي',
  nested: '[REPLY|cmw18wgo400|rlc30xcwktdpj|[REPLY|a1|Kuky Hussein|اهلا] هاي]\nرد على الرد',
  cutNested: '[REPLY|m2|Kuky|[REPLY|a1|Kuky Hussein|' + 'x'.repeat(60) + ']\nنص الرد',
  pipeInQuote: '[REPLY|m3|أحمد|سعر | 5000 | نهائي]\nتمام',
  headerOnly: '[REPLY|m4|أحمد|عرض السعر]',
  emptyBody: '[REPLY|m5|أحمد|عرض السعر]\n',
}

describe('D-521 reply header handling', () => {
  it('parses every legacy and current wire shape without leaking the header', () => {
    expect(parseMessageText(SHAPES.simple)).toMatchObject({ isReply: true, replyText: 'مرحبا', text: 'هاي' })
    const nested = parseMessageText(SHAPES.nested)
    expect(nested.isReply).toBe(true)
    expect(nested.text).toBe('رد على الرد')
    expect(nested.replyText).toBe('هاي')
    expect(parseMessageText(SHAPES.cutNested).text).toBe('نص الرد')
    expect(parseMessageText(SHAPES.pipeInQuote)).toMatchObject({ replyText: 'سعر | 5000 | نهائي', text: 'تمام' })
    expect(parseMessageText(SHAPES.headerOnly)).toMatchObject({ isReply: true, text: '' })
    expect(parseMessageText(SHAPES.emptyBody).text).toBe('')
    expect(parseMessageText('رسالة عادية')).toEqual({ isReply: false, text: 'رسالة عادية' })
    expect(parseMessageText('')).toEqual({ isReply: false, text: '' })
  })

  it('preview and display text never contain REPLY header characters', () => {
    for (const content of Object.values(SHAPES)) {
      expect(getMessagePreviewText(content)).not.toMatch(/REPLY|\[|\]/)
      expect(getMessageDisplayText(content)).not.toMatch(/REPLY/)
    }
    expect(getMessagePreviewText(SHAPES.headerOnly)).toBe('عرض السعر')
    expect(getMessagePreviewText('[REPLY|m|n|]\n')).toBe('رد على رسالة')
  })

  it('conversation list preview renders the clean text for a nested reply', async () => {
    await render(
      <ChatItemCard
        room={roomWith(SHAPES.nested)}
        currentUserId="user-1"
        onPress={jest.fn()}
        onArchive={jest.fn()}
        onPin={jest.fn()}
        onMarkRead={jest.fn()}
      />
    )
    expect(screen.getByText('رد على الرد')).toBeTruthy()
    expect(screen.queryByText(/REPLY/)).toBeNull()
  })

  it('reply-to-a-reply quote is one clean level and the stored header stays parseable', () => {
    const quote = getReplyQuoteForMessage({ type: 'TEXT', content: SHAPES.nested })
    expect(quote).toBe('رد على الرد')
    const header = `[REPLY|id9|أنت|${quote}]\nالرد الجديد`
    expect(parseMessageText(header)).toMatchObject({ replyText: 'رد على الرد', text: 'الرد الجديد' })
    expect(sanitizeReplyQuote('a | b ] c [ d\ne')).toBe('a b c d e')
    expect(sanitizeReplyQuote('x'.repeat(300)).length).toBe(100)
    expect(getReplyQuoteForMessage({ type: 'IMAGE', content: '' })).toBe('صورة')
  })

  it('copy text for a reply is the body only', () => {
    expect(getMessageDisplayText(SHAPES.simple)).toBe('هاي')
    expect(getMessageDisplayText('نص عادي')).toBe('نص عادي')
  })
})

describe('D-521 N5: card mappers keep createdAt so Home cards show the time', () => {
  it('mapListingToCard and mapServiceToCard copy createdAt', () => {
    const createdAt = '2026-12-01T10:00:00.000Z'
    expect(mapListingToCard({ id: 'l1', title: 't', createdAt }).createdAt).toBe(createdAt)
    expect(mapServiceToCard({ id: 's1', title: 't', createdAt }).createdAt).toBe(createdAt)
  })
})
