import React, { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME_BANNERS, type HomeBanner } from '../../../../constants/homeBanners'
import { gradientPoints } from '../../../../utils/gradientPoints'
import { HOME } from '../../homeTokens'
import { swipedFromStart } from '../../utils/horizontalScroll'

const FILL = [Colors.homeBannerStart, Colors.homeBannerMid, Colors.homeBannerEnd] as const

interface BannerCarouselProps {
  onOpen: (banner: HomeBanner) => void
}

/** The app's own banners in one row that swipes, with a dot for each under it. */
export const BannerCarousel = React.memo(function BannerCarousel({ onOpen }: BannerCarouselProps) {
  const { width: screenWidth } = useWindowDimensions()
  const width = Math.round(screenWidth * HOME.banner.widthShare)
  const step = width + HOME.banner.gap
  const [shown, setShown] = useState(0)

  const onScroll = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      setShown(Math.max(0, Math.round(swipedFromStart(nativeEvent) / step)))
    },
    [step],
  )

  return (
    <View style={s.block} testID="home-banners">
      <ScrollView
        testID="home-banners-row"
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={32}
        contentContainerStyle={s.row}
      >
        {HOME_BANNERS.map((banner) => (
          <Banner key={banner.id} banner={banner} width={width} onOpen={onOpen} />
        ))}
      </ScrollView>
      <View style={s.dots}>
        {HOME_BANNERS.map(({ id }, index) => (
          <View key={id} testID={`home-banner-dot-${id}`} style={[s.dot, index === shown && s.dotShown]} />
        ))}
      </View>
    </View>
  )
})

interface BannerProps extends BannerCarouselProps {
  banner: HomeBanner
  width: number
}

const Banner = React.memo(function Banner({ banner, width, onOpen }: BannerProps) {
  const { start, end } = gradientPoints(250, width, HOME.banner.height)
  return (
    <Pressable
      testID={`home-banner-${banner.id}`}
      onPress={() => onOpen(banner)}
      accessibilityRole="button"
      accessibilityLabel={`${banner.title}، ${banner.text}`}
    >
      <LinearGradient colors={FILL} start={start} end={end} style={[s.card, { width }]}>
        <View style={s.circle} />
        <View style={s.words}>
          <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {banner.title}
          </Text>
          <Text style={s.text} numberOfLines={2} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {banner.text}
          </Text>
        </View>
        <View style={s.action}>
          <Text style={s.actionText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {banner.action}
          </Text>
        </View>
      </LinearGradient>
    </Pressable>
  )
})

const s = StyleSheet.create({
  block: { marginBottom: HOME.banner.after },
  row: { flexDirection: 'row', gap: HOME.banner.gap, paddingHorizontal: HOME.side },
  card: {
    height: HOME.banner.height,
    borderRadius: HOME.banner.radius,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingStart: 20,
    paddingEnd: 16,
  },
  circle: {
    position: 'absolute',
    end: -52,
    top: -74,
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 28,
    borderColor: Colors.homeSky20,
  },
  words: { flex: 1, minWidth: 0 },
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: HOME.banner.title,
    lineHeight: HOME.banner.titleLine,
    color: Colors.white,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  text: {
    marginTop: 4,
    fontFamily: 'Almarai_400Regular',
    fontSize: HOME.banner.text,
    lineHeight: HOME.banner.textLine,
    color: Colors.whiteAlpha90,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  action: {
    height: HOME.banner.action,
    paddingHorizontal: 20,
    borderRadius: HOME.banner.action / 2,
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  actionText: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 13,
    lineHeight: 20,
    color: Colors.homeBannerAction,
    writingDirection: 'rtl',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: HOME.banner.dot, marginTop: HOME.banner.dotsTop },
  dot: {
    width: HOME.banner.dot,
    height: HOME.banner.dot,
    borderRadius: HOME.banner.dot / 2,
    backgroundColor: Colors.homeDot,
  },
  dotShown: { width: HOME.banner.dotShown, backgroundColor: Colors.primaryStrong },
})
