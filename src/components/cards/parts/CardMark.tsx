import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import type { CardSize } from '../cardSize'
import { CardText } from './CardText'

/** The one mark on the photo: what the deal is, or the condition. */
export function CardMark({ label, size }: { label: string; size: CardSize }) {
  const look = LOOKS[size]
  return (
    <View testID="card-mark" style={[s.mark, look.mark]}>
      <CardText style={[s.label, look.label]}>{label}</CardText>
    </View>
  )
}

const s = StyleSheet.create({
  mark: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: Colors.primaryStrong,
  },
  markOnLarge: {
    top: 12,
    start: 12,
  },
  markOnRow: {
    top: 10,
    start: 10,
  },
  markOnSmall: {
    top: 8,
    start: 8,
    paddingHorizontal: 8,
  },
  label: {
    color: Colors.white,
  },
  labelOnLarge: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11,
    lineHeight: 17,
  },
  labelOnRow: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 10,
    lineHeight: 15,
  },
  labelOnSmall: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 10.5,
    lineHeight: 16,
  },
})

const LOOKS = {
  large: { mark: s.markOnLarge, label: s.labelOnLarge },
  row: { mark: s.markOnRow, label: s.labelOnRow },
  featured: { mark: s.markOnRow, label: s.labelOnRow },
  small: { mark: s.markOnSmall, label: s.labelOnSmall },
} as const
