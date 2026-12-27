import React from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { Colors } from '../../constants/colors'
import { STATE } from './stateTokens'

/** The white panel a state stands on inside a list. */
export function StatePanel({ style, children }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[s.panel, style]}>{children}</View>
}

const s = StyleSheet.create({
  panel: {
    marginHorizontal: STATE.side,
    paddingVertical: STATE.panel.padding,
    borderRadius: STATE.panel.radius,
    backgroundColor: Colors.white,
    justifyContent: 'center',
  },
})
