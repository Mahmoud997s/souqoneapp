import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { CARD_NEGOTIABLE_LABEL } from '../../../utils/cardAccessibility'
import type { ListingCardModel } from '../model/cardModel'
import { rowCardLayout } from '../rowCardLayout'
import { CardText } from './CardText'

/** What a card in a row that swipes says under the photo: the price and the name. */
export function RowCardFacts({ model }: { model: ListingCardModel }) {
  return (
    <>
      <View style={s.priceRow}>
        <CardText testID="card-price" style={s.price}>{model.priceLabel}</CardText>
        {model.isNegotiable && <CardText style={s.note}>{CARD_NEGOTIABLE_LABEL}</CardText>}
      </View>
      <CardText testID="card-title" style={s.title}>{model.title}</CardText>
    </>
  )
}

const s = StyleSheet.create({
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  price: {
    flexShrink: 1,
    ...Typography.heading.heavy,
    color: Colors.primaryStrong,
  },
  note: {
    flexShrink: 0,
    ...Typography.tiny.regular,
    color: Colors.cardSecondary,
  },
  title: {
    ...Typography.body.bold,
    color: Colors.cardTitle,
  },
})
