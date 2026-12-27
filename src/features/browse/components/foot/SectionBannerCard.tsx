import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE } from '../../browseTokens'
import type { SectionBanner } from '../../model/section'

const { banner: BANNER } = BROWSE

/** The section's banner at the end of its list. The scene's upper strip rises over the card's edge. */
export function SectionBannerCard({ banner, onPress }: { banner: SectionBanner; onPress: () => void }) {
  const { title, text, action, scene, rise } = banner
  return (
    <Pressable
      testID="browse-banner"
      style={s.place}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title} ${action}`}
    >
      {({ pressed }) => (
        <>
          <View style={s.card}>
            <Image source={scene} style={s.scene} accessible={false} />
          </View>
          <Image source={rise} style={s.rise} accessible={false} />
          <View style={s.words}>
            <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {title}
            </Text>
            <Text style={s.text} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {text}
            </Text>
            <View style={[s.action, pressed && s.pressed]}>
              <Text style={s.actionText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
                {action}
              </Text>
              <Ionicons name="arrow-back" size={16} color={Colors.homeBannerActionText} />
            </View>
          </View>
        </>
      )}
    </Pressable>
  )
}

const s = StyleSheet.create({
  place: { height: BANNER.height, marginTop: BANNER.top, overflow: 'hidden' },
  card: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    height: BANNER.card,
    borderRadius: BANNER.radius,
    overflow: 'hidden',
    backgroundColor: Colors.browseBanner,
  },
  // The scene stands on the card's far lower corner at one size, so a narrower phone loses only the empty side.
  scene: { position: 'absolute', end: 0, bottom: 0, ...BANNER.scene },
  rise: { position: 'absolute', end: 0, bottom: BANNER.scene.height - BANNER.rise, width: BANNER.scene.width, height: BANNER.rise },
  words: {
    position: 'absolute',
    start: BANNER.side,
    bottom: 0,
    height: BANNER.card,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  title: { ...BANNER.title, color: Colors.white, textAlign: 'left', writingDirection: 'rtl' },
  text: { ...BANNER.text, color: Colors.browseBannerText, textAlign: 'left', writingDirection: 'rtl' },
  action: {
    height: BANNER.action,
    marginTop: BANNER.actionTop,
    paddingHorizontal: 18,
    borderRadius: BANNER.action / 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.homeBannerAction,
  },
  pressed: { transform: [{ scale: 0.96 }] },
  actionText: { ...BANNER.actionText, color: Colors.homeBannerActionText, writingDirection: 'rtl' },
})
