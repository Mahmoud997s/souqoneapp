import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { CARD_NEGOTIABLE_LABEL } from '../../../utils/cardAccessibility'
import { CardText } from './CardText'

interface CardPriceRowProps {
  priceLabel: string
  isNegotiable: boolean
  /** How long ago the listing was posted, or '' when unknown. */
  timeLabel: string
}

export function CardPriceRow({ priceLabel, isNegotiable, timeLabel }: CardPriceRowProps) {
  return (
    <View style={s.row}>
      <View style={s.priceSide}>
        <CardText testID="card-price" style={s.price}>{priceLabel}</CardText>
        {isNegotiable && <CardText style={s.note}>{CARD_NEGOTIABLE_LABEL}</CardText>}
      </View>
      <CardText testID="card-time" style={s.note}>{timeLabel}</CardText>
    </View>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  priceSide: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  price: {
    flexShrink: 1,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 20,
    lineHeight: 28,
    color: Colors.primaryStrong,
  },
  note: {
    flexShrink: 0,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: Colors.cardSecondary,
  },
})
