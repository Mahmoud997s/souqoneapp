import React from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import { HOME } from '../../homeTokens'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { NoticeWords } from './NoticeWords'
import { StateArt } from '../../../../components/states/StateArt'
import { StateButton } from '../../../../components/states/StateButton'

/** A page of ads is on its way: at the end of the feed, or in the place of pages let go above. */
export function MoreAdsLoading({ testID }: { testID: string }) {
  return (
    <View style={s.loading} testID={testID} accessibilityLiveRegion="polite">
      <ActivityIndicator size="small" color={Colors.primaryStrong} />
      <Text style={s.loadingText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {HOME_FEED_TEXTS.loadingMore}
      </Text>
    </View>
  )
}

/** That page did not come. The ads around it stay. */
export function MoreAdsError({ testID, onRetry }: { testID: string; onRetry: () => void }) {
  return (
    <View style={s.error} testID={testID} accessibilityLiveRegion="assertive">
      <View style={s.row}>
        <StateArt kind="server" width={HOME.state.smallArt} />
        <NoticeWords {...HOME_FEED_TEXTS.moreError} />
      </View>
      <View style={s.button}>
        <StateButton testID="home-more-retry" label={HOME_FEED_TEXTS.retry} icon="refresh" onPress={onRetry} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  loading: {
    height: HOME.state.loadingMore,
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
    marginHorizontal: HOME.side,
    padding: 16,
    borderRadius: HOME.state.panelRadius,
    backgroundColor: Colors.white,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: { flexDirection: 'row', marginTop: 12 },
})
