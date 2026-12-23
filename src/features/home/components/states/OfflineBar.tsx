import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'

/** The connection is gone and the ads that came before it stay. It stands over the page and does not scroll with it. */
export function OfflineBar() {
  return (
    <View style={s.place} testID="home-feed-offline" accessibilityLiveRegion="polite">
      <View style={s.bar}>
        <View style={s.icon}>
          <MaterialCommunityIcons name="wifi-off" size={16} color={Colors.primaryStrong} />
        </View>
        <Text style={s.text} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {HOME_FEED_TEXTS.offlineBar}
        </Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  place: { paddingHorizontal: HOME.side, paddingBottom: HOME.offline.after, backgroundColor: Colors.homePage },
  bar: {
    minHeight: HOME.offline.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: HOME.offline.radius,
    backgroundColor: Colors.cardMintSurface,
  },
  icon: {
    width: HOME.offline.icon,
    height: HOME.offline.icon,
    borderRadius: HOME.offline.icon / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  text: {
    flexShrink: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: HOME.offline.text,
    lineHeight: HOME.offline.textLine,
    color: Colors.homeOfflineText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
