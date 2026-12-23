import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { SELLER_ROW_HEIGHT, largeCardLayout } from './largeCardLayout'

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
        <View style={[s.fill, s.specs, largeCardLayout.specs]} />
        <View style={[s.sellerRow, largeCardLayout.seller]}>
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
    height: 40,
    borderRadius: 12,
  },
  sellerRow: {
    height: SELLER_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
