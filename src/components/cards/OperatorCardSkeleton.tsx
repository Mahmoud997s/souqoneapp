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
      <View style={[operatorCardLayout.facts, s.facts]}>
        <View style={[s.fill, s.fact]} />
        <View style={[s.fill, s.fact]} />
      </View>
      <View style={operatorCardLayout.lastRow}>
        <View style={s.priceSide}>
          <View style={[s.fill, s.price]} />
        </View>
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
  facts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  fact: {
    width: 84,
    height: 10,
    borderRadius: 5,
  },
  priceSide: {
    flex: 1,
  },
  price: {
    width: 72,
    height: 14,
    borderRadius: 7,
  },
})
