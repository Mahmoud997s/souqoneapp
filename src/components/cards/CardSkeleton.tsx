import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { largeCardLayout, SELLER_PHOTO_SIZE } from './largeCardLayout'

const SPECS = [1, 2, 3]

/** A large listing card while it loads: the card's own box and rows, empty. */
export function CardSkeleton() {
  return (
    <View testID="card-skeleton" style={largeCardLayout.card}>
      <View style={[largeCardLayout.photo, s.fill]} />
      <View style={largeCardLayout.body}>
        <View style={s.priceRow}>
          <View style={[s.fill, s.price]} />
        </View>
        <View style={[s.titleRow, largeCardLayout.title]}>
          <View style={[s.fill, s.title]} />
        </View>
        <View style={[s.specs, largeCardLayout.specs]}>
          {SPECS.map((spec) => <View key={spec} style={[s.fill, s.spec]} />)}
        </View>
        <View style={[s.lastRow, largeCardLayout.lastRow]}>
          <View style={[s.fill, s.avatar]} />
          <View style={[s.fill, s.name]} />
          <View style={[s.fill, s.chat]} />
        </View>
      </View>
    </View>
  )
}

// Each height is the line height of the text it stands for.
const s = StyleSheet.create({
  fill: {
    backgroundColor: Colors.slateBorder,
  },
  priceRow: {
    height: 28,
    justifyContent: 'center',
  },
  price: {
    width: 120,
    height: 18,
    borderRadius: 9,
  },
  titleRow: {
    height: 24,
    justifyContent: 'center',
  },
  title: {
    width: '70%',
    height: 14,
    borderRadius: 7,
  },
  specs: {
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  spec: {
    width: 64,
    height: 12,
    borderRadius: 6,
  },
  lastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: SELLER_PHOTO_SIZE,
    height: SELLER_PHOTO_SIZE,
    borderRadius: SELLER_PHOTO_SIZE / 2,
  },
  name: {
    width: 90,
    height: 12,
    borderRadius: 6,
  },
  chat: {
    width: 92,
    height: 36,
    borderRadius: 18,
    marginStart: 'auto',
  },
})
