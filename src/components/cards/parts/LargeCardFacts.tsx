import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { largeCardLayout } from '../largeCardLayout'
import type { ListingCardModel } from '../model/cardModel'
import { CardPriceRow } from './CardPriceRow'
import { CardSpecsGrid } from './CardSpecsGrid'
import { CardText } from './CardText'

interface LargeCardFactsProps {
  model: ListingCardModel
  /** How long ago the listing was posted, or '' when unknown. */
  timeLabel: string
}

/** What a large card says under the photo: the price, the name and three facts. */
export function LargeCardFacts({ model, timeLabel }: LargeCardFactsProps) {
  return (
    <>
      <CardPriceRow priceLabel={model.priceLabel} isNegotiable={model.isNegotiable} timeLabel={timeLabel} />
      <CardText testID="card-title" style={[s.title, largeCardLayout.title]}>{model.title}</CardText>
      {model.specs.length > 0 && (
        <View style={largeCardLayout.specs}>
          <CardSpecsGrid specs={model.specs} />
        </View>
      )}
    </>
  )
}

const s = StyleSheet.create({
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: 24,
    color: Colors.cardTitle,
  },
})
