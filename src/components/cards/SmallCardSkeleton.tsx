import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'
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
        <View style={s.titleRow}>
          <View style={[s.fill, s.title]} />
        </View>
        <View style={[s.specsRow, smallCardLayout.specs]}>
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
    height: Typography.title.heavy.lineHeight,
    justifyContent: 'center',
  },
  price: {
    width: 80,
    height: 14,
    borderRadius: 7,
  },
  titleRow: {
    height: Typography.body.bold.lineHeight,
    justifyContent: 'center',
  },
  specsRow: {
    height: Typography.small.regular.lineHeight,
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
    height: Typography.small.regular.lineHeight,
    justifyContent: 'center',
  },
})
