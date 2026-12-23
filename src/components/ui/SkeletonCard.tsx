import { useEffect, useRef } from 'react'
import { View, ViewStyle, StyleSheet, Animated } from 'react-native'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'

export interface SkeletonCardProps {
  style?: ViewStyle
  fullWidth?: boolean
  imageHeight?: number
  compactBody?: boolean
}

export function SkeletonCard({
  style,
  fullWidth = false,
  imageHeight: imageHeightProp,
  compactBody = false,
}: SkeletonCardProps) {
  const opacity = useRef(new Animated.Value(0.45)).current

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 800, useNativeDriver: true }),
      ])
    )
    animation.start()
    return () => animation.stop()
  }, [opacity])

  const imageHeight = imageHeightProp
    ? imageHeightProp
    : fullWidth
    ? CardSystem.fullWidthHeight
    : CardSystem.aspectRatioHeight

  return (
    <View style={[s.card, fullWidth && { width: '100%' }, style]}>
      <Animated.View style={{ opacity }}>
        {/* Image — aspectRatio 4/3 */}
        <View style={[s.image, { height: imageHeight }, s.placeholder]} />

        <View testID="skeleton-card-body" style={[s.body, compactBody && s.bodyCompact]}>
          {/* Title */}
          <View style={[s.titleRow, compactBody && s.titleRowCompact]}>
            <View style={[s.titleLine, s.placeholder]} />
          </View>

          {/* Spec pills */}
          <View style={[s.chipsRow, compactBody && s.chipsRowCompact]}>
            <View style={[s.chip, compactBody && s.chipCompact, s.placeholder]} />
            <View style={[s.chip, compactBody && s.chipCompact, s.placeholder]} />
            <View style={[s.chip, compactBody && s.chipCompact, s.placeholder]} />
          </View>

          {/* Seller: a full row with the quick chat button, or one short line on slider cards */}
          {compactBody ? (
            <View style={s.sellerLine}>
              <View style={[s.sellerLineFill, s.placeholder]} />
            </View>
          ) : (
            <View style={s.sellerRow}>
              <View style={[s.avatar, s.placeholder]} />
              <View style={[s.sellerNameFill, s.placeholder]} />
              <View style={[s.chatFill, s.placeholder]} />
            </View>
          )}
        </View>
      </Animated.View>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: CardSystem.radius.outer,
    ...CardSystem.styles.border,
    ...CardSystem.styles.softShadow,
    overflow: 'hidden',
  },
  placeholder: {
    backgroundColor: Colors.slateBorder,
  },
  image: {
    width: '100%',
  },
  // Same sizes as ListingCardBase's body, so the swap from skeleton to card does not jump.
  body: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
  },
  bodyCompact: {
    paddingHorizontal: 10,
    paddingTop: 7,
    paddingBottom: 7,
  },
  titleRow: {
    height: 20,
    marginBottom: 8,
    justifyContent: 'center',
  },
  titleRowCompact: {
    height: 18,
    marginBottom: 4,
  },
  titleLine: {
    width: '70%',
    height: 14,
    borderRadius: 7,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  chipsRowCompact: {
    marginBottom: 4,
  },
  chip: {
    width: 48,
    height: 23,
    borderRadius: CardSystem.radius.inner,
  },
  chipCompact: {
    height: 22,
  },
  // paddingTop 8 + top border 1 + 29 content = 38
  sellerRow: {
    height: 38,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.slateSubtleBg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  sellerNameFill: {
    flex: 1,
    height: 11,
    borderRadius: 5.5,
    maxWidth: 90,
    marginRight: 'auto',
  },
  chatFill: {
    width: 92,
    height: 29,
    borderRadius: 12,
  },
  sellerLine: {
    height: 16,
    justifyContent: 'center',
  },
  sellerLineFill: {
    width: 110,
    height: 10,
    borderRadius: 5,
  },
})

/** Read by the card height tests. @internal */
export const skeletonCardStyles = s

