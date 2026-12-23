import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { CardText } from './CardText'

/** The one mark on the photo: what the deal is, or the condition. */
export function CardMark({ label }: { label: string }) {
  return (
    <View testID="card-mark" style={s.mark}>
      <CardText style={s.label}>{label}</CardText>
    </View>
  )
}

const s = StyleSheet.create({
  mark: {
    position: 'absolute',
    top: 12,
    start: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: Colors.primaryStrong,
  },
  label: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 11,
    lineHeight: 17,
    color: Colors.white,
  },
})
