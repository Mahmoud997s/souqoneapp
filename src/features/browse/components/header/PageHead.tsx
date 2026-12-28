import React from 'react'
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import type { BrowseSection } from '../../model/section'

const { top: TOP } = BROWSE

interface PageHeadProps {
  section: BrowseSection
  title: string
  /** How much of it is left as it scrolls away, from 1 to 0. */
  share: SharedValue<number>
  /** None on a page that nothing led to. */
  onBack?: () => void
  onLayout: (event: LayoutChangeEvent) => void
  onSearchLayout: (event: LayoutChangeEvent) => void
  /** The search. */
  children: React.ReactNode
  /** What stands under the search. */
  under?: React.ReactNode
}

/** The page's first lines: the way back and the section's name, its big line, and the search. */
export function PageHead({ section, title, share, onBack, onLayout, onSearchLayout, children, under }: PageHeadProps) {
  const fading = useAnimatedStyle(() => ({ opacity: share.value }))
  const [first, second] = section.headline
  return (
    <Animated.View style={fading} onLayout={onLayout} testID="browse-head">
      <View style={[s.bar, !onBack && s.barAlone]}>
        {onBack && (
          <Pressable testID="browse-back" style={s.back} onPress={onBack} accessibilityRole="button" accessibilityLabel={T.back}>
            <Ionicons name="chevron-forward" size={TOP.backIcon} color={Colors.cardTitle} />
          </Pressable>
        )}
        <Text style={s.title} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {title}
        </Text>
      </View>
      <Text style={s.headline} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {`${first} ${second}`}
      </Text>
      <View style={s.search} onLayout={onSearchLayout}>
        {children}
      </View>
      {under}
    </Animated.View>
  )
}

const s = StyleSheet.create({
  bar: { height: TOP.bar, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10 },
  barAlone: { paddingHorizontal: BROWSE.side },
  back: { width: TOP.back, height: TOP.back, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, ...TOP.title, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  headline: {
    paddingHorizontal: BROWSE.side,
    ...TOP.headline,
    color: Colors.primaryStrong,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  search: {
    flexDirection: 'row',
    paddingTop: TOP.searchTop,
    paddingHorizontal: BROWSE.side,
    paddingBottom: TOP.searchAfter,
  },
})
