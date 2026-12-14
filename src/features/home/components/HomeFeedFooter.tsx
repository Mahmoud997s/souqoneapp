import React from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { SupportHelpButton } from '../../../components/ui/SupportHelpButton'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Radius } from '../../../constants/radius'
import { CardSystem } from '../../../constants/cardSystem'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'

export interface HomeFeedFooterProps {
  isFetchingMore: boolean
  isMoreError: boolean
  /** The feed is over: the end text, the support button and back to top. */
  isEnd: boolean
  /** Guest reached the per-phone limit: ask to sign in instead of retry. */
  guestLimited: boolean
  onRetryMore: () => void
  onBackToTop: () => void
  onSignIn: () => void
}

/** A page is loading (bottom of the list, or a gap left at the top, P9). */
export function HomeFeedLoadingBox({ testID }: { testID: string }) {
  return (
    <View style={s.box} testID={testID}>
      <ActivityIndicator color={Colors.primary} />
    </View>
  )
}

/** A page failed: the inline error with its retry. */
export function HomeFeedRetryBox({ testID, onRetry }: { testID: string; onRetry: () => void }) {
  return (
    <View style={s.box} testID={testID}>
      <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {HOME_FEED_TEXTS.moreError}
      </Text>
      <TouchableOpacity style={s.button} onPress={onRetry} accessibilityRole="button">
        <Ionicons name="refresh" size={16} color={Colors.primary} />
        <Text style={s.buttonText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {HOME_FEED_TEXTS.retry}
        </Text>
      </TouchableOpacity>
    </View>
  )
}

/** Bottom of the list (plan 6.1): loading more, inline error, or the end. */
export function HomeFeedFooter({
  isFetchingMore,
  isMoreError,
  isEnd,
  guestLimited,
  onRetryMore,
  onBackToTop,
  onSignIn,
}: HomeFeedFooterProps) {
  if (isFetchingMore) return <HomeFeedLoadingBox testID="home-feed-loading-more" />

  if (isMoreError && guestLimited) {
    return (
      <View style={s.box} testID="home-feed-guest-limit">
        <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>{HOME_FEED_TEXTS.guestLimit}</Text>
        <TouchableOpacity style={s.button} onPress={onSignIn} accessibilityRole="button">
          <Text style={s.buttonText} maxFontSizeMultiplier={CardSystem.maxFontScale}>{HOME_FEED_TEXTS.signIn}</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (isMoreError) return <HomeFeedRetryBox testID="home-feed-more-error" onRetry={onRetryMore} />

  if (isEnd) {
    return (
      <View style={s.box} testID="home-feed-end">
        <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>{HOME_FEED_TEXTS.end}</Text>
        <TouchableOpacity style={s.button} onPress={onBackToTop} accessibilityRole="button" testID="home-feed-back-to-top">
          <Ionicons name="arrow-up" size={16} color={Colors.primary} />
          <Text style={s.buttonText} maxFontSizeMultiplier={CardSystem.maxFontScale}>{HOME_FEED_TEXTS.backToTop}</Text>
        </TouchableOpacity>
        <SupportHelpButton style={s.support} />
      </View>
    )
  }

  return <View style={s.spacer} />
}

const s = StyleSheet.create({
  box: { alignItems: 'center', paddingVertical: Spacing.space6, paddingHorizontal: Spacing.space5, gap: Spacing.space3 },
  text: { color: Colors.textMuted, fontSize: 14, fontFamily: 'Almarai_400Regular', textAlign: 'center', writingDirection: 'rtl' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space1,
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  buttonText: { color: Colors.primary, fontSize: 14, fontFamily: 'Almarai_700Bold' },
  support: { alignSelf: 'stretch', marginTop: Spacing.space2 },
  spacer: { height: Spacing.space8 },
})
