import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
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
})
