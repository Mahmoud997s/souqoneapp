import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { smallCardLayout } from './smallCardLayout'

/** A small card while it loads: the card's own box and rows, empty. */
export function SmallCardSkeleton() {
  return (
    <View testID="small-card-skeleton" style={smallCardLayout.card}>
      <View style={[smallCardLayout.photo, s.fill]} />
      <View style={smallCardLayout.body}>
        <View style={s.priceRow}>
          <View style={[s.fill, s.price]} />
        </View>
        <View style={[s.textRow, smallCardLayout.title]}>
          <View style={[s.fill, s.title]} />
        </View>
        <View style={[s.textRow, smallCardLayout.specs]}>
          <View style={[s.fill, s.specs]} />
        </View>
        <View style={smallCardLayout.lastRowLine}>
          <View style={s.placeRow}>
            <View style={[s.fill, s.specs]} />
          </View>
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
    height: 24,
    justifyContent: 'center',
  },
  price: {
    width: 80,
    height: 14,
    borderRadius: 7,
  },
  textRow: {
    height: 20,
    justifyContent: 'center',
  },
  title: {
    width: '85%',
    height: 12,
    borderRadius: 6,
  },
  specs: {
    width: '60%',
    height: 10,
    borderRadius: 5,
  },
  placeRow: {
    height: 19,
    justifyContent: 'center',
  },
})
