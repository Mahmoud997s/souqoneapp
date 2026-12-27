import React from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'
import { NoticeWords, type Notice } from './NoticeWords'
import { StateArt } from './StateArt'
import { StateButton } from './StateButton'
import { STATE } from './stateTokens'

/** A page of ads is on its way: at the end of the list, or in the place of pages let go above. */
export function MoreAdsLoading({ testID, label }: { testID: string; label: string }) {
  return (
    <View style={s.loading} testID={testID} accessibilityLiveRegion="polite">
      <ActivityIndicator size="small" color={Colors.primaryStrong} />
      <Text style={s.loadingText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
    </View>
  )
}

interface MoreAdsErrorProps {
  testID: string
  notice: Notice
  retryLabel: string
  onRetry: () => void
}

/** That page did not come. The ads around it stay. */
export function MoreAdsError({ testID, notice, retryLabel, onRetry }: MoreAdsErrorProps) {
  return (
    <View style={s.error} testID={testID} accessibilityLiveRegion="assertive">
      <View style={s.row}>
        <StateArt kind="server" width={STATE.smallArt} />
        <NoticeWords {...notice} />
      </View>
      <View style={s.button}>
        <StateButton testID={`${testID}-retry`} label={retryLabel} icon="refresh" onPress={onRetry} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  loading: {
    height: STATE.loadingMore,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    ...Typography.label.bold,
    color: Colors.cardSecondary,
    writingDirection: 'rtl',
  },
  error: {
    marginHorizontal: STATE.side,
    padding: 16,
    borderRadius: STATE.panel.radius,
    backgroundColor: Colors.white,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: { flexDirection: 'row', marginTop: 12 },
})
