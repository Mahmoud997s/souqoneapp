import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'

/** The ads on the screen could not be read again. They stay, and the reader may try once more. */
export function StaleBar({ isRetrying, onRetry }: { isRetrying: boolean; onRetry: () => void }) {
  return (
    <View style={s.place} testID="browse-stale" accessibilityLiveRegion="assertive">
      <View style={s.bar}>
        <Ionicons name="refresh" size={16} color={Colors.stateArtWait} />
        <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.stale}
        </Text>
        <Pressable
          testID="browse-stale-retry"
          style={s.retry}
          onPress={onRetry}
          disabled={isRetrying}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={T.retry}
          accessibilityState={{ busy: isRetrying }}
        >
          {isRetrying ? (
            <ActivityIndicator size="small" color={Colors.primaryStrong} />
          ) : (
            <Text style={s.retryText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {T.retry}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  place: { paddingTop: 6, paddingBottom: 4, paddingHorizontal: BROWSE.side },
  bar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingStart: 12,
    paddingEnd: 8,
    borderRadius: 14,
    backgroundColor: Colors.orangeBg,
  },
  text: { flex: 1, ...Typography.label.bold, color: Colors.browseStaleText, textAlign: 'left', writingDirection: 'rtl' },
  retry: {
    minWidth: 96,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.white,
  },
  retryText: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
})
