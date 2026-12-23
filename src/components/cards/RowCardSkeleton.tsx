import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { rowCardLayout } from './rowCardLayout'

/** The card of a swiping row while it loads: the card's own box and rows, empty. */
export function RowCardSkeleton() {
  return (
    <View testID="row-card-skeleton" style={rowCardLayout.card}>
      <View style={[rowCardLayout.photo, s.fill]} />
      <View style={rowCardLayout.body}>
        <View style={s.priceRow}>
          <View style={[s.fill, s.price]} />
        </View>
        <View style={[s.titleRow, rowCardLayout.title]}>
          <View style={[s.fill, s.title]} />
        </View>
        <View style={[rowCardLayout.lastRowLine, s.lastRow]}>
          <View style={[s.fill, s.place]} />
          <View style={[s.fill, s.button]} />
        </View>
      </View>
    </View>
  )
}

// Each height is the line height of the text it stands for, or the height of the button.
const s = StyleSheet.create({
  fill: {
    backgroundColor: Colors.slateBorder,
  },
  priceRow: {
    height: 24,
    justifyContent: 'center',
  },
  price: {
    width: 90,
    height: 15,
    borderRadius: 7.5,
  },
  titleRow: {
    height: 20,
    justifyContent: 'center',
  },
  title: {
    width: '80%',
    height: 12,
    borderRadius: 6,
  },
  lastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  place: {
    width: 50,
    height: 10,
    borderRadius: 5,
  },
  button: {
    width: 104,
    height: 32,
    borderRadius: 16,
  },
})
