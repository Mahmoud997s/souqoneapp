import React from 'react'
import { StyleSheet } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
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
    ...Typography.heading.heavy,
    color: Colors.primaryStrong,
  },
  period: {
    ...Typography.tiny.regular,
    color: Colors.cardSecondary,
  },
  askForPrice: {
    ...Typography.label.bold,
    color: Colors.cardSecondary,
  },
})
