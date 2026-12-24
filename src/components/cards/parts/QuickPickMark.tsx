import React from 'react'
import { StyleSheet, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { CardText } from './CardText'

/** A quick pick says that it is one, in the place of the listing's own mark. */
export function QuickPickMark() {
  return (
    <View testID="card-quick-pick" style={s.mark}>
      <MaterialCommunityIcons name="lightning-bolt" size={14} color={Colors.white} />
      <CardText style={s.label}>اختيار سريع</CardText>
    </View>
  )
}

const s = StyleSheet.create({
  mark: {
    position: 'absolute',
    top: 10,
    start: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 26,
    paddingStart: 8,
    paddingEnd: 10,
    borderRadius: 13,
    backgroundColor: Colors.primaryStrong,
  },
  label: {
    ...Typography.small.heavy,
    color: Colors.white,
  },
})
