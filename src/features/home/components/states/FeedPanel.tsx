import React from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'

/** The soft panel a state stands on inside the feed. */
export function FeedPanel({ style, children }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[s.panel, style]}>{children}</View>
}

const s = StyleSheet.create({
  panel: {
    marginHorizontal: HOME.side,
    paddingVertical: HOME.state.panelPadding,
    borderRadius: HOME.state.panelRadius,
    backgroundColor: Colors.cardSoftSurface,
    justifyContent: 'center',
  },
})
