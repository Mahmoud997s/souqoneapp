import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import type { CardSpec, ListingCardModel } from '../model/cardModel'
import { rowCardLayout } from '../rowCardLayout'
import { CardText } from './CardText'
import { DRAWN_ONLY } from './drawnOnly'

/** The one fact a card in a row has room for: the first its name does not say already. */
export function rowCardSpec({ title, specs }: Pick<ListingCardModel, 'title' | 'specs'>): CardSpec | undefined {
  return specs.find(({ label }) => !title.includes(label)) ?? specs[0]
}

/** The last row of a card in a row: the place and one fact, under a line. */
export function RowCardPlace({ model, place }: { model: ListingCardModel; place: string }) {
  const spec = rowCardSpec(model)
  if (!place && !spec) return null
  return (
    <View testID="card-row-place" style={[s.row, rowCardLayout.lastRowLine]} {...DRAWN_ONLY}>
      <View style={s.place}>
        {place ? <Fact icon="location-outline" label={place} /> : null}
      </View>
      {spec && <Fact {...spec} />}
    </View>
  )
}

function Fact({ icon, label }: CardSpec) {
  return (
    <View style={s.fact}>
      <Ionicons name={icon} size={13} color={Colors.textMuted} />
      <CardText style={s.label}>{label}</CardText>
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
  // The place is the one that is cut when both do not fit.
  place: {
    flexShrink: 1,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  label: {
    flexShrink: 1,
    ...Typography.small.regular,
    color: Colors.cardSecondary,
  },
})
