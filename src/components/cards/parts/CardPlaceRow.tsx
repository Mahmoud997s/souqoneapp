import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { CardText } from './CardText'

export function CardPlaceRow({ place }: { place: string }) {
  return (
    <View testID="card-place" style={s.row}>
      <Ionicons name="location-outline" size={12} color={Colors.textMuted} />
      <CardText style={s.place}>{place}</CardText>
    </View>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  place: {
    flexShrink: 1,
    ...Typography.small.regular,
    color: Colors.cardSecondary,
  },
})
