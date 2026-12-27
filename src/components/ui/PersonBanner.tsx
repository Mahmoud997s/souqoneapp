import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import type { SharedValue } from 'react-native-reanimated'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { createShadow } from '../../constants/shadows'
import type { PersonBannerContent } from '../../types/personBanner.types'
import { PhotoGlow } from './motion/PhotoGlow'
import { PERSON_BANNER as BANNER, type PersonBannerLayout } from './personBannerLayout'

const { height, person: PERSON } = BANNER
/** On a narrow phone, or with large letters, a line gets smaller before it is cut. */
const SMALLEST_TEXT = 0.6

interface PersonBannerProps {
  testID: string
  banner: PersonBannerContent
  layout: PersonBannerLayout
  /** How far the light that passes over it has gone. */
  glow?: SharedValue<number> | null
  onPress: () => void
}

/** A banner of the app's own. The person's head rises over the card's upper edge. */
export function PersonBanner({ testID, banner, layout, glow, onPress }: PersonBannerProps) {
  const personWidth = PERSON.height * banner.person.ratio
  return (
    <Pressable
      testID={testID}
      style={[s.place, { width: layout.width }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${banner.title}، ${banner.text}`}
    >
      <View style={s.card}>
        <View style={s.clip}>
          <Image source={banner.scene} style={[s.scene, layout.scene]} accessible={false} />
        </View>
        <View style={s.standing}>
          <Image
            source={banner.person.image}
            style={[s.person, { width: personWidth, end: layout.personMiddle - personWidth / 2 }]}
            accessible={false}
          />
        </View>
        <View style={[s.words, { width: layout.wordsRoom - personWidth / 2 }]}>
          <Text
            style={s.title}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={SMALLEST_TEXT}
            maxFontSizeMultiplier={CardSystem.maxFontScale}
          >
            {banner.title}
          </Text>
          <Text
            style={s.text}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={SMALLEST_TEXT}
            maxFontSizeMultiplier={CardSystem.maxFontScale}
          >
            {banner.text}
          </Text>
          <View style={s.action}>
            <Text style={s.actionText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {banner.action}
            </Text>
            <Ionicons name="arrow-back" size={BANNER.actionIcon} color={Colors.homeBannerActionText} />
          </View>
        </View>
        {glow && (
          <View style={s.clip} pointerEvents="none">
            <PhotoGlow testID={`${testID}-glow`} progress={glow} width={layout.width} height={height} />
          </View>
        )}
      </View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  place: { height: PERSON.height, justifyContent: 'flex-end' },
  // Everything is inside it: on Android what casts a shadow is drawn over what stands beside it.
  card: {
    height,
    borderRadius: BANNER.radius,
    backgroundColor: Colors.homeBanner,
    ...createShadow({ color: Colors.barShadow, offsetY: 5, opacity: 0.16, radius: 7, elevation: 4 }),
  },
  clip: { ...StyleSheet.absoluteFill, borderRadius: BANNER.radius, overflow: 'hidden' },
  scene: { position: 'absolute' },
  /** As tall as the person, and round like the card at its lower corners, so a sleeve stays inside it on a narrow phone. */
  standing: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    height: PERSON.height,
    borderBottomLeftRadius: BANNER.radius,
    borderBottomRightRadius: BANNER.radius,
    overflow: 'hidden',
  },
  person: { position: 'absolute', bottom: 0, height: PERSON.height },
  words: {
    position: 'absolute',
    start: BANNER.side,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  title: {
    ...BANNER.title,
    color: Colors.white,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  text: {
    ...BANNER.text,
    color: Colors.homeBannerText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  action: {
    height: BANNER.action,
    marginTop: BANNER.actionTop,
    paddingHorizontal: 16,
    borderRadius: BANNER.action / 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.homeBannerAction,
  },
  actionText: {
    ...BANNER.actionText,
    color: Colors.homeBannerActionText,
    writingDirection: 'rtl',
  },
})
