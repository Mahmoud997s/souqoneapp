import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Colors } from '../../../../constants/colors'
import { createShadow } from '../../../../constants/shadows'
import { BROWSE } from '../../browseTokens'

const { size: SIZE, icon: ICON } = BROWSE.circles.badge

/** On the corner of a circle that leads to another section: the arrow of the prototype, thicker than the icon set's. */
export function LinkBadge() {
  return (
    <View style={s.badge}>
      <Svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" stroke={Colors.primaryStrong} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M17 17 7 7M7 15V7h8" />
      </Svg>
    </View>
  )
}

const s = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: 0,
    end: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    ...createShadow({ color: Colors.barShadow, offsetY: 1, opacity: 0.1, radius: 2, elevation: 1 }),
  },
})
