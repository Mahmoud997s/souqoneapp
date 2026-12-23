import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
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
      <CardText testID="card-title" style={[s.title, rowCardLayout.title]}>{model.title}</CardText>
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
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 17,
    lineHeight: 24,
    color: Colors.primaryStrong,
  },
  note: {
    flexShrink: 0,
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 17,
    color: Colors.cardSecondary,
  },
  title: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.cardTitle,
  },
})
