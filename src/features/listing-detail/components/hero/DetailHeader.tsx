import React from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  brandHeaderHeight,
  BrandHeaderButton,
  BrandHeaderFill,
  BrandHeaderRow,
  BrandHeaderTitle,
  BrandStatusBar,
  headerRowTop,
} from '../../../../components/navigation/BrandHeader'
import { useGlassSupport } from '../../../../components/navigation/glassSupport'
import { Colors } from '../../../../constants/colors'
import { DETAIL } from '../parts/detailTokens'

const SHOWN_AT = DETAIL.heroHeight - DETAIL.compactHeaderLead
const FADE = 24

export interface DetailHeaderProps {
  title: string
  scrollY: SharedValue<number>
  onBack: () => void
  onShare: () => void
  /** Null on the owner's own ad. */
  favorite: { isFavorite: boolean; isBusy: boolean; toggle: () => void } | null
}

/**
 * The buttons over the photo. Once the photo leaves the screen the brand header and the ad's title
 * fade in behind them, on the UI thread: scrolling draws nothing again.
 */
export function DetailHeader({ title, scrollY, onBack, onShare, favorite }: DetailHeaderProps) {
  const insets = useSafeAreaInsets()
  const glassSupport = useGlassSupport()
  const fade = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [SHOWN_AT - FADE, SHOWN_AT], [0, 1], Extrapolation.CLAMP),
  }))
  return (
    <View style={[s.header, { height: brandHeaderHeight(insets.top) }]} pointerEvents="box-none" testID="detail-header">
      <BrandStatusBar />
      <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents="none">
        <BrandHeaderFill insetTop={insets.top} testID="detail-header-fill" />
      </Animated.View>
      <BrandHeaderRow
        top={headerRowTop(insets.top)}
        start={
          <BrandHeaderButton testID="nav-back-button" label="الرجوع" icon="arrow-forward-outline" glassSupport={glassSupport} onPress={onBack} />
        }
        center={
          <Animated.View style={fade} pointerEvents="none">
            <BrandHeaderTitle title={title} titleTestID="detail-header-title" />
          </Animated.View>
        }
        end={
          <>
            <BrandHeaderButton testID="btn-detail-share" label="مشاركة" icon="share-social-outline" glassSupport={glassSupport} onPress={onShare} />
            {favorite ? (
              <BrandHeaderButton
                testID="nav-favorite-button"
                label={favorite.isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                icon={favorite.isFavorite ? 'heart' : 'heart-outline'}
                iconColor={favorite.isFavorite ? Colors.error : undefined}
                busy={favorite.isBusy}
                glassSupport={glassSupport}
                onPress={favorite.toggle}
              />
            ) : null}
          </>
        }
      />
    </View>
  )
}

const s = StyleSheet.create({ header: { position: 'absolute', top: 0, start: 0, end: 0, zIndex: 50 } })
