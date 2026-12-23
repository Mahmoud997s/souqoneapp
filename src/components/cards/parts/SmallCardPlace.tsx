import React from 'react'
import { View } from 'react-native'
import { smallCardLayout } from '../smallCardLayout'
import { CardPlaceRow } from './CardPlaceRow'
import { DRAWN_ONLY } from './drawnOnly'

/** The last row of a small card: the place alone, under a line. Nothing where the listing does not say. */
export function SmallCardPlace({ place }: { place: string }) {
  if (!place) return null
  return (
    <View style={smallCardLayout.lastRowLine} {...DRAWN_ONLY}>
      <CardPlaceRow place={place} />
    </View>
  )
}
