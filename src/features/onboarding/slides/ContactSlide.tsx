import React from 'react'
import { Image as NativeImage, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { bubbleStyles } from '../../../components/chat/bubbleStyles'
import { ChatRoomNavTitle } from '../../../components/chat/ChatRoomNavTitle'
import { ListingBanner } from '../../../components/chat/ListingBanner'
import { BrandHeaderFill, brandHeaderHeight, headerRowTop } from '../../../components/navigation/BrandHeader'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { CONTACT_SAMPLE } from '../onboardingTexts'
import { slideSurface } from './slideSurface'

const CAR = require('../../../../assets/images/onboarding/listing-car.webp')
/** The heights of the voice message's bars. */
const VOICE_BARS = [8, 14, 10, 18, 12, 20, 9, 15, 11, 17, 8, 13, 10, 6]

const ignore = () => {}

function Bubble({ isOwn, children }: { isOwn: boolean; children: React.ReactNode }) {
  return (
    <View style={isOwn ? bubbleStyles.msgOwn : bubbleStyles.msgOther}>
      <View style={[bubbleStyles.msgBubble, isOwn ? bubbleStyles.msgBubbleOwn : bubbleStyles.msgBubbleOther, s.bubble]}>
        {children}
      </View>
    </View>
  )
}

function Words({ isOwn, text }: { isOwn: boolean; text: string }) {
  return (
    <Bubble isOwn={isOwn}>
      <Text style={bubbleStyles.msgTxt} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {text}
      </Text>
    </Bubble>
  )
}

function RoomHeader() {
  return (
    <View style={s.header}>
      <BrandHeaderFill insetTop={0} testID="onboarding-chat-fill" />
      <View style={s.headerRow}>
        <ChatRoomNavTitle displayName={CONTACT_SAMPLE.seller} isOnline />
      </View>
    </View>
  )
}

function CarBanner() {
  const photoUri = NativeImage.resolveAssetSource(CAR)?.uri
  const listing = { ...CONTACT_SAMPLE.listing, dealType: 'SALE' as const, images: photoUri ? [{ url: photoUri }] : [] }
  return (
    <View style={s.banner}>
      <ListingBanner listing={listing} entityType="CAR" onPress={ignore} />
    </View>
  )
}

function VoiceMessage() {
  return (
    <Bubble isOwn={false}>
      <View style={s.voice}>
        <Ionicons name="play" size={16} color={Colors.primaryStrong} />
        {VOICE_BARS.map((height, i) => (
          <View key={i} style={[s.voiceBar, { height }]} />
        ))}
        <Text style={s.voiceTime}>{CONTACT_SAMPLE.voiceLength}</Text>
      </View>
    </Bubble>
  )
}

/** The place to write, drawn: nothing is typed or recorded here. */
function Composer() {
  return (
    <View style={s.composer}>
      <View style={s.input}>
        <Text style={s.hint} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {CONTACT_SAMPLE.inputHint}
        </Text>
      </View>
      <View style={s.mic}>
        <Ionicons name="mic-outline" size={18} color={Colors.white} />
      </View>
    </View>
  )
}

/** A buyer and a seller in the chat room, about one car. */
export function ContactSlide() {
  return (
    <View style={[slideSurface.card, s.room]}>
      <RoomHeader />
      <CarBanner />
      <View style={s.messages}>
        {CONTACT_SAMPLE.beforePhoto.map((message) => (
          <Words key={message.text} {...message} />
        ))}
        <Bubble isOwn={false}>
          <Image source={CAR} style={s.photo} contentFit="cover" />
        </Bubble>
        {CONTACT_SAMPLE.afterPhoto.map((message) => (
          <Words key={message.text} {...message} />
        ))}
        <VoiceMessage />
      </View>
      <Composer />
    </View>
  )
}

const s = StyleSheet.create({
  room: { flex: 1, borderRadius: 20 },
  header: { height: brandHeaderHeight(0) },
  headerRow: {
    flexDirection: 'row',
    paddingTop: headerRowTop(0),
    paddingHorizontal: Spacing.space3,
  },
  banner: { backgroundColor: Colors.surface },
  messages: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    gap: Spacing.space2,
    padding: Spacing.space3,
  },
  bubble: { maxWidth: '82%' },
  photo: { width: 190, height: 104, borderRadius: 10 },
  voice: {
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'center',
    gap: 2,
    height: 24,
  },
  voiceBar: {
    width: 2.5,
    borderRadius: 2,
    backgroundColor: Colors.primaryStrong,
    opacity: 0.55,
  },
  voiceTime: {
    marginLeft: Spacing.space2,
    ...Typography.tiny.regular,
    color: Colors.textMuted,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2,
    backgroundColor: Colors.page,
    borderTopWidth: 1,
    borderTopColor: Colors.chatInputBorder,
  },
  input: {
    flex: 1,
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.space3,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.chatInputBorder,
  },
  hint: {
    ...Typography.small.regular,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  mic: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryStrong,
  },
})
