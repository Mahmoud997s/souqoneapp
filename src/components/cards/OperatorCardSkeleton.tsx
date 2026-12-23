import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { OPERATOR_AVATAR_SIZE, operatorCardLayout } from './operatorCardLayout'

/** An operator's card while it loads: the card's own box and rows, empty. */
export function OperatorCardSkeleton() {
  return (
    <View testID="operator-card-skeleton" style={operatorCardLayout.card}>
      <View style={operatorCardLayout.top}>
        <View style={[s.fill, s.avatar]} />
        <View style={s.who}>
          <View style={[s.fill, s.name]} />
          <View style={[s.fill, s.place]} />
        </View>
      </View>
      <View style={operatorCardLayout.chips}>
        <View style={[s.fill, s.chip]} />
        <View style={[s.fill, s.chip]} />
      </View>
      <View style={operatorCardLayout.contact}>
        <View style={[s.fill, operatorCardLayout.contactButton]} />
        <View style={[s.fill, operatorCardLayout.contactButton]} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  fill: {
    backgroundColor: Colors.slateBorder,
  },
  avatar: {
    width: OPERATOR_AVATAR_SIZE,
    height: OPERATOR_AVATAR_SIZE,
    borderRadius: OPERATOR_AVATAR_SIZE / 2,
  },
  who: {
    gap: 8,
  },
  name: {
    width: 120,
    height: 12,
    borderRadius: 6,
  },
  place: {
    width: 80,
    height: 9,
    borderRadius: 4.5,
  },
  chip: {
    width: 84,
    height: 22,
    borderRadius: 10,
  },
})
