import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { STATE } from './stateTokens'

/** The connection is gone and the ads that came before it stay. It stands over the page and does not scroll with it. */
export function OfflineBar({ testID, text }: { testID: string; text: string }) {
  return (
    <View style={s.place} testID={testID} accessibilityLiveRegion="polite">
      <View style={s.bar}>
        <View style={s.icon}>
          <MaterialCommunityIcons name="wifi-off" size={16} color={Colors.primaryStrong} />
        </View>
        <Text style={s.text} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {text}
        </Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  place: { paddingHorizontal: STATE.side, paddingBottom: STATE.offline.after },
  bar: {
    minHeight: STATE.offline.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: STATE.offline.radius,
    backgroundColor: Colors.cardMintSurface,
  },
  icon: {
    width: STATE.offline.icon,
    height: STATE.offline.icon,
    borderRadius: STATE.offline.icon / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  text: {
    flexShrink: 1,
    ...STATE.offline.text,
    color: Colors.homeOfflineText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
