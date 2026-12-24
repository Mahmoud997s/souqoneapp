import React, { useContext } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { FeaturedGlowContext } from '../../../../components/cards/parts/FeaturedGlow'
import { PhotoGlow } from '../../../../components/ui/motion/PhotoGlow'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { HomeBanner } from '../../../../constants/homeBanners'
import { createShadow } from '../../../../constants/shadows'
import { HOME } from '../../homeTokens'
import type { BannerLayout } from '../../utils/bannerLayout'

const { height, person: PERSON } = HOME.banner
/** On a narrow phone, or with large letters, a line gets smaller before it is cut. */
const SMALLEST_TEXT = 0.6

interface BannerProps {
  banner: HomeBanner
  layout: BannerLayout
  onOpen: (banner: HomeBanner) => void
}

/** One of the app's own banners. The person's head rises over the card's upper edge. */
export function Banner({ banner, layout, onOpen }: BannerProps) {
  const glow = useContext(FeaturedGlowContext)
  const personWidth = PERSON.height * banner.person.ratio
  return (
    <Pressable
      testID={`home-banner-${banner.id}`}
      style={[s.place, { width: layout.width }]}
      onPress={() => onOpen(banner)}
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
            <Ionicons name="arrow-back" size={HOME.banner.actionIcon} color={Colors.homeBannerActionText} />
          </View>
        </View>
        {glow && (
          <View style={s.clip} pointerEvents="none">
            <PhotoGlow testID="home-banner-glow" progress={glow} width={layout.width} height={height} />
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
    borderRadius: HOME.banner.radius,
    backgroundColor: Colors.homeBanner,
    ...createShadow({ color: Colors.barShadow, offsetY: 5, opacity: 0.16, radius: 7, elevation: 4 }),
  },
  clip: { ...StyleSheet.absoluteFill, borderRadius: HOME.banner.radius, overflow: 'hidden' },
  scene: { position: 'absolute' },
  /** As tall as the person, and round like the card at its lower corners, so a sleeve stays inside it on a narrow phone. */
  standing: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    height: PERSON.height,
    borderBottomLeftRadius: HOME.banner.radius,
    borderBottomRightRadius: HOME.banner.radius,
    overflow: 'hidden',
  },
  person: { position: 'absolute', bottom: 0, height: PERSON.height },
  words: {
    position: 'absolute',
    start: HOME.banner.side,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: HOME.banner.title,
    lineHeight: HOME.banner.titleLine,
    color: Colors.white,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  text: {
    marginTop: HOME.banner.textTop,
    fontFamily: 'Almarai_400Regular',
    fontSize: HOME.banner.text,
    lineHeight: HOME.banner.textLine,
    color: Colors.homeBannerText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  action: {
    height: HOME.banner.action,
    marginTop: HOME.banner.actionTop,
    paddingHorizontal: 16,
    borderRadius: HOME.banner.action / 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.homeBannerAction,
  },
  actionText: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: HOME.banner.actionText,
    lineHeight: 20,
    color: Colors.homeBannerActionText,
    writingDirection: 'rtl',
  },
})
