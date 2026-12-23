import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { CardText } from './CardText'

/** Fades the photo of a listing that is over, and says why. */
export function CardStatusOverlay({ label }: { label: string }) {
  return (
    <View testID="card-status" style={[StyleSheet.absoluteFill, s.fade]}>
      <View style={s.mark}>
        <CardText style={s.label}>{label}</CardText>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  fade: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.whiteAlpha50,
  },
  mark: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: Colors.white,
  },
  label: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: 22,
    color: Colors.cardBody,
  },
})
