import React, { useCallback, useContext, useMemo, useRef } from 'react'
import { I18nManager, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated'
import { PERSON_BANNER, personBannerLayout } from '../../../../components/ui/personBannerLayout'
import { Colors } from '../../../../constants/colors'
import { HOME_BANNERS, type HomeBanner } from '../../../../constants/homeBanners'
import { HOME } from '../../homeTokens'
import { useBannerTurns } from '../../hooks/useBannerTurns'
import { offsetOfSwipe, swipedFromStart } from '../../utils/horizontalScroll'
import { Banner } from './Banner'
import { BannersTurnContext } from './HomeMotion'

/** The people stand this much higher than their cards. */
const HEADROOM = PERSON_BANNER.person.height - PERSON_BANNER.height

interface BannerCarouselProps {
  onOpen: (banner: HomeBanner) => void
}

/**
 * The app's own banners in one row that swipes and turns by itself, with a dot for each under it.
 * A turn is a scroll of the phone's own, and moves the dots alone: nothing is drawn again.
 */
export const BannerCarousel = React.memo(function BannerCarousel({ onOpen }: BannerCarouselProps) {
  const { width: screenWidth } = useWindowDimensions()
  const width = Math.round(screenWidth * HOME.banner.widthShare)
  const layout = useMemo(() => personBannerLayout(width), [width])
  const step = width + HOME.banner.gap
  const rowWidth = HOME_BANNERS.length * step - HOME.banner.gap + 2 * HOME.side
  const hidden = rowWidth - screenWidth
  const { isRTL } = I18nManager

  const row = useRef<Animated.ScrollView>(null)
  const swiped = useSharedValue(0)
  const shown = useDerivedValue(() => Math.max(0, Math.round(swiped.value / step)))
  const onScroll = useAnimatedScrollHandler((event) => {
    swiped.value = swipedFromStart(event, isRTL)
  })

  const turn = useCallback(() => {
    const next = (shown.value + 1) % HOME_BANNERS.length
    row.current?.scrollTo({ x: offsetOfSwipe(next * step, hidden, isRTL), animated: true })
  }, [shown, step, hidden, isRTL])
  const underFinger = useBannerTurns(useContext(BannersTurnContext), turn)

  return (
    <View style={s.block} testID="home-banners">
      <Animated.ScrollView
        ref={row}
        testID="home-banners-row"
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={32}
        style={s.scroll}
        contentContainerStyle={s.row}
        {...underFinger}
      >
        {HOME_BANNERS.map((banner) => (
          <Banner key={banner.id} banner={banner} layout={layout} onOpen={onOpen} />
        ))}
      </Animated.ScrollView>
      <View style={s.dots}>
        {HOME_BANNERS.map(({ id }, index) => (
          <Dot key={id} id={id} index={index} shown={shown} />
        ))}
      </View>
    </View>
  )
})

interface DotProps {
  id: HomeBanner['id']
  index: number
  shown: SharedValue<number>
}

function Dot({ id, index, shown }: DotProps) {
  const style = useAnimatedStyle(() =>
    index === shown.value
      ? { width: HOME.banner.dotShown, backgroundColor: Colors.primaryStrong }
      : { width: HOME.banner.dot, backgroundColor: Colors.homeDot },
  )
  return <Animated.View testID={`home-banner-dot-${id}`} style={[s.dot, style]} />
}

const s = StyleSheet.create({
  block: { marginBottom: HOME.banner.after },
  // The row cuts what is outside it, so it takes the room of the heads and of the shadow from the space around it.
  scroll: { marginTop: -HEADROOM, marginBottom: -HOME.banner.shadowRoom },
  row: {
    flexDirection: 'row',
    gap: HOME.banner.gap,
    paddingHorizontal: HOME.side,
    paddingBottom: HOME.banner.shadowRoom,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: HOME.banner.dot, marginTop: HOME.banner.dotsTop },
  dot: { height: HOME.banner.dot, borderRadius: HOME.banner.dot / 2 },
})
