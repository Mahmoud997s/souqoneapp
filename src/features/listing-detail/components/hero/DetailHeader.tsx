import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { brandHeaderHeight, headerRowTop } from '../../../../components/navigation/BrandHeader'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { DETAIL, detailText } from '../parts/detailTokens'
import { HeaderButton } from './HeaderButton'
import { HeaderStatusBar } from './HeaderStatusBar'

const FADE = 24

export interface DetailHeaderProps {
  title: string
  subtitle?: string
  /** The page's scroll, when the header starts over a photo. Without it the white bar is always up. */
  scrollY?: SharedValue<number>
  /** How tall the photo or cover is that the page starts with. */
  heroHeight?: number
  onBack: () => void
  onShare?: () => void
  /** Null on the owner's own ad. */
  favorite?: { isFavorite: boolean; isBusy: boolean; toggle: () => void } | null
}

/**
 * Dark glass buttons over the photo. Once the photo leaves the screen they turn into a white bar with
 * the ad's title and price, on the UI thread: scrolling draws nothing again.
 */
export function DetailHeader({ title, subtitle, scrollY, heroHeight = DETAIL.heroHeight, onBack, onShare, favorite }: DetailHeaderProps) {
  const insets = useSafeAreaInsets()
  const shownAt = heroHeight - DETAIL.compactHeaderLead
  const fold = useDerivedValue(() =>
    scrollY ? interpolate(scrollY.value, [shownAt - FADE, shownAt], [0, 1], Extrapolation.CLAMP) : 1,
  )
  const shown = useAnimatedStyle(() => ({ opacity: fold.value }))
  return (
    <View style={[s.header, { height: brandHeaderHeight(insets.top) }]} pointerEvents="box-none" testID="detail-header">
      <HeaderStatusBar fold={fold} overPhoto={scrollY !== undefined} />
      <Animated.View style={[s.bar, shown]} pointerEvents="none" testID="detail-header-bar" />
      <View style={[s.row, { marginTop: headerRowTop(insets.top) }]} pointerEvents="box-none">
        <HeaderButton testID="nav-back-button" label="الرجوع" icon="arrow-forward-outline" fold={fold} onPress={onBack} />
        <Animated.View style={[s.words, shown]} pointerEvents="none">
          <Text
            style={[s.title, !scrollY && s.centred]}
            numberOfLines={1}
            maxFontSizeMultiplier={CardSystem.maxFontScale}
            testID="detail-header-title"
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={s.subtitle} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {subtitle}
            </Text>
          ) : null}
        </Animated.View>
        {onShare ? (
          <HeaderButton testID="btn-detail-share" label="مشاركة" icon="share-social-outline" fold={fold} onPress={onShare} />
        ) : (
          <View style={s.spacer} />
        )}
        {favorite ? (
          <HeaderButton
            testID="nav-favorite-button"
            label={favorite.isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            icon={favorite.isFavorite ? 'heart' : 'heart-outline'}
            color={favorite.isFavorite ? Colors.error : undefined}
            isBusy={favorite.isBusy}
            fold={fold}
            onPress={favorite.toggle}
          />
        ) : null}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  header: { position: 'absolute', top: 0, start: 0, end: 0, zIndex: 50 },
  bar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    end: 0,
    // The app's one page colour, near white: a bar paints nothing of its own.
    backgroundColor: Colors.page,
    borderBottomWidth: 1,
    borderBottomColor: Colors.homeEdge,
  },
  row: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: DETAIL.pageSide, gap: 8 },
  words: { flex: 1 },
  title: { ...detailText.strong },
  centred: { textAlign: 'center' },
  subtitle: { ...detailText.link },
  spacer: { width: 36 },
})
