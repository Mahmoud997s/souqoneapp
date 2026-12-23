import React from 'react'
import { StyleSheet } from 'react-native'
import { Colors } from '../../../constants/colors'
import type { OperatorCardModel } from '../model/operatorCardModel'
import { CardText } from './CardText'

/** The wage for a day or an hour, or that it is asked for. */
export function OperatorPrice({ price, priceLabel }: Pick<OperatorCardModel, 'price' | 'priceLabel'>) {
  if (!price) return <CardText testID="operator-price" style={s.askForPrice}>{priceLabel}</CardText>
  return (
    <CardText testID="operator-price" style={s.price}>
      {price.amount}
      <CardText style={s.period}>{` / ${price.period}`}</CardText>
    </CardText>
  )
}

const s = StyleSheet.create({
  price: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 17,
    lineHeight: 24,
    color: Colors.primaryStrong,
  },
  period: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    color: Colors.cardSecondary,
  },
  askForPrice: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 24,
    color: Colors.cardSecondary,
  },
})
