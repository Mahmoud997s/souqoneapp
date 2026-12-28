import React, { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { CardMark } from '../../../components/cards/parts/CardMark'
import { CardPlaceRow } from '../../../components/cards/parts/CardPlaceRow'
import { WANTED_MARK } from '../../../components/cards/model/cardMark'
import { ChatItemCard } from '../../../components/chat/ChatItemCard'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { ChatRoom } from '../../../types/listing.types'
import { PART_REQUEST_SAMPLE } from '../onboardingTexts'
import { slideSurface } from './slideSurface'

const PHOTO = require('../../../../assets/images/onboarding/part-request.webp')

/** The sample replies as the chat list's own rows take them. */
function sampleRooms(now: number): ChatRoom[] {
  return PART_REQUEST_SAMPLE.replies.map((reply) => {
    const sentAt = new Date(now - reply.minutesAgo * 60_000).toISOString()
    return {
      id: reply.id,
      entityType: 'PART',
      entityId: reply.id,
      participants: [{ id: reply.id, username: reply.id, displayName: reply.name }],
      lastMessage: { id: reply.id, content: reply.text, createdAt: sentAt },
      unreadCount: reply.unread,
      updatedAt: sentAt,
    }
  })
}

const ignore = () => {}

/** Someone asks for a part, and sellers answer in the messages. */
export function PartRequestSlide() {
  const [rooms] = useState(() => sampleRooms(Date.now()))
  return (
    <View style={s.slide}>
      <View style={[slideSurface.card, s.request]}>
        <View style={s.photo}>
          <Image source={PHOTO} style={StyleSheet.absoluteFill} contentFit="cover" />
          <CardMark label={WANTED_MARK} size="large" />
        </View>
        <View style={s.body}>
          <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {PART_REQUEST_SAMPLE.title}
          </Text>
          <CardPlaceRow place={PART_REQUEST_SAMPLE.place} />
        </View>
      </View>
      <Text style={s.caption} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {PART_REQUEST_SAMPLE.repliesTitle}
      </Text>
      <View style={slideSurface.card}>
        {rooms.map((room) => (
          <ChatItemCard key={room.id} room={room} onPress={ignore} />
        ))}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  slide: { flex: 1, gap: Spacing.space3 },
  request: { flex: 1 },
  photo: { flex: 1 },
  body: {
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2,
  },
  title: {
    ...Typography.small.heavy,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  caption: {
    ...Typography.small.heavy,
    color: Colors.primaryStrong,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
