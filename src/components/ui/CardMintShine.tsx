import React from 'react'
import { StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Colors } from '../../constants/colors'

/**
 * The "mint with shine" fill of a card's soft button (Dec 11 card look): a
 * static white-to-pale-mint gradient and a white hairline along the top edge.
 * Put it first inside a button that clips (overflow hidden) and draws its own
 * teal border. No blur, no animation.
 */
export function CardMintShine() {
  return (
    <>
      <LinearGradient pointerEvents="none" colors={[Colors.white, Colors.paleMint]} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={s.topHighlight} />
    </>
  )
}

const s = StyleSheet.create({
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.white,
  },
})
