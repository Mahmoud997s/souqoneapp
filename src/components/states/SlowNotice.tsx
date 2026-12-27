import React from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { NoticeWords, type Notice } from './NoticeWords'
import { STATE } from './stateTokens'

const ICON_BOX = 36

/** After a long wait the page says that the connection is slow, instead of loading in silence. */
export function SlowNotice({ testID, notice }: { testID: string; notice: Notice }) {
  return (
    <View style={s.notice} testID={testID} accessibilityLiveRegion="polite">
      <View style={s.icon}>
        <MaterialCommunityIcons name="wifi-strength-1" size={20} color={Colors.primaryStrong} />
      </View>
      <NoticeWords {...notice} />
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
    marginHorizontal: STATE.side,
    marginBottom: 16,
    padding: 16,
    borderRadius: STATE.panel.radius,
    backgroundColor: Colors.white,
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
