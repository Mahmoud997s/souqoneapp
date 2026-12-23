import React from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { NoticeWords } from './NoticeWords'

const ICON_BOX = 36

/** After a long wait the page says that the connection is slow, instead of loading in silence. */
export function SlowNotice() {
  return (
    <View style={s.notice} testID="home-feed-slow" accessibilityLiveRegion="polite">
      <View style={s.icon}>
        <MaterialCommunityIcons name="wifi-strength-1" size={20} color={Colors.primaryStrong} />
      </View>
      <NoticeWords {...HOME_FEED_TEXTS.slow} />
      <ActivityIndicator size="small" color={Colors.primaryStrong} />
    </View>
  )
}

const s = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
    marginHorizontal: HOME.side,
    marginBottom: 16,
    padding: 16,
    borderRadius: HOME.state.panelRadius,
    backgroundColor: Colors.cardSoftSurface,
  },
  icon: {
    width: ICON_BOX,
    height: ICON_BOX,
    borderRadius: ICON_BOX / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
})
