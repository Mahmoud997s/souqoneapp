import React from 'react'
import { StyleSheet } from 'react-native'
import { Colors } from '../../../constants/colors'
import type { ListingCardModel } from '../model/cardModel'
import { smallCardLayout } from '../smallCardLayout'
import { CardText } from './CardText'

/** As many facts as fit in one line of half a screen. */
const SHOWN_SPECS = 2

/** What a small card says under the photo: the price, the name and two facts in words. */
export function SmallCardFacts({ model }: { model: ListingCardModel }) {
  const specs = model.specs.slice(0, SHOWN_SPECS).map(({ label }) => label)
  return (
    <>
      <CardText testID="card-price" style={s.price}>{model.priceLabel}</CardText>
      <CardText testID="card-title" style={[s.title, smallCardLayout.title]}>{model.title}</CardText>
      {specs.length > 0 && (
        <CardText testID="card-specs" style={[s.specs, smallCardLayout.specs]}>{specs.join(' · ')}</CardText>
      )}
    </>
  )
}

const s = StyleSheet.create({
  price: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: 24,
    color: Colors.primaryStrong,
  },
  title: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.cardTitle,
  },
  specs: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 20,
    color: Colors.cardSecondary,
  },
})
