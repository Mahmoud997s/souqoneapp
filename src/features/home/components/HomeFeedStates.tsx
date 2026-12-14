import React, { useEffect } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import type { HomeFeedErrorKind } from '../api/homeFeed'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { CardSystem } from '../../../constants/cardSystem'

/** First open failed (plan 6.3): full-height error with one retry. */
export function HomeFeedErrorState({ kind, onRetry }: { kind: HomeFeedErrorKind; onRetry: () => void }) {
  const t = HOME_FEED_TEXTS.error[kind]
  return (
    <View testID={`home-feed-error-${kind}`} style={s.state}>
      <EmptyState
        icon={kind === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
        title={t.title}
        subtitle={t.subtitle}
        actionLabel={HOME_FEED_TEXTS.retry}
        onAction={onRetry}
      />
    </View>
  )
}

/** Loaded and empty, for all or for one tab (plan 6.3), with "add listing". */
export function HomeFeedEmptyState({ section, onAddListing }: { section: HomeFeedSection; onAddListing: () => void }) {
  const t = HOME_FEED_TEXTS.empty[section]
  return (
    <View testID={`home-feed-empty-${section}`} style={s.state}>
      <EmptyState
        icon="albums-outline"
        title={t.title}
        subtitle={t.subtitle}
        actionLabel={HOME_FEED_TEXTS.addListing}
        onAction={onAddListing}
      />
    </View>
  )
}

/** Offline with what is already loaded (plan 6.3). */
export function HomeOfflineBar() {
  return (
    <View style={s.offline} testID="home-feed-offline" accessibilityLiveRegion="polite">
      <Ionicons name="cloud-offline-outline" size={16} color={Colors.textMuted} />
      <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.offlineText}>{HOME_FEED_TEXTS.offlineBar}</Text>
    </View>
  )
}

/** "New listings" pill (plan 6.3). Its final look and motion come in phase 5. */
/** Prototype popIn: rises 12 px and grows from 0.95 with spring-fast's small overshoot. */
const PILL_RISE = 12
const PILL_FROM_SCALE = 0.95
const PILL_SPRING = { damping: 13, stiffness: 260, mass: 0.7 }
const PILL_REDUCED_FADE = { duration: 200 }

export interface HomeNewAdsPillProps {
  count: number
  capped: boolean
  onPress: () => void
  /** Bottom edge of the header as it opens and folds; the pill sits just under it. */
  headerBottom?: SharedValue<number>
  reduceMotion?: boolean
}

/** "New listings" pill (plan 6.3, motion 6.6): springs in under the header. */
export function HomeNewAdsPill({ count, capped, onPress, headerBottom, reduceMotion = false }: HomeNewAdsPillProps) {
  if (count <= 0) return null
  return (
    <PillBody count={count} capped={capped} onPress={onPress} headerBottom={headerBottom} reduceMotion={reduceMotion} />
  )
}

function PillBody({ count, capped, onPress, headerBottom, reduceMotion }: Required<Omit<HomeNewAdsPillProps, 'headerBottom'>> & Pick<HomeNewAdsPillProps, 'headerBottom'>) {
  const shown = useSharedValue(0)
  useEffect(() => {
    shown.value = reduceMotion ? withTiming(1, PILL_REDUCED_FADE) : withSpring(1, PILL_SPRING)
  }, [reduceMotion, shown])

  const wrapStyle = useAnimatedStyle(() => {
    const p = shown.value
    // Placed under the header with a transform only, so the header's motion never lays it out again.
    const under = (headerBottom ? headerBottom.value : 0) + Spacing.space3
    return {
      opacity: Math.min(1, Math.max(0, p)),
      transform: reduceMotion
        ? [{ translateY: under }]
        : [{ translateY: under - PILL_RISE * (1 - p) }, { scale: PILL_FROM_SCALE + (1 - PILL_FROM_SCALE) * p }],
    }
  })

  return (
    <Animated.View pointerEvents="box-none" style={[s.pillWrap, wrapStyle]}>
      <TouchableOpacity style={s.pill} onPress={onPress} accessibilityRole="button" testID="home-new-ads-pill">
        <Ionicons name="arrow-up" size={14} color={Colors.white} />
        <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.pillText}>{HOME_FEED_TEXTS.newAds(count, capped)}</Text>
      </TouchableOpacity>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  state: { paddingTop: Spacing.space8, paddingHorizontal: Spacing.space5 },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    marginHorizontal: Spacing.space4,
    marginBottom: Spacing.space3,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2,
    borderRadius: 10,
    backgroundColor: Colors.surfaceAlt,
  },
  offlineText: { flex: 1, fontSize: 13, fontFamily: 'Almarai_400Regular', color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
  pillWrap: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space1,
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space2,
    borderRadius: 999,
    backgroundColor: Colors.primary,
  },
  pillText: { color: Colors.white, fontSize: 13, fontFamily: 'Almarai_700Bold' },
})
