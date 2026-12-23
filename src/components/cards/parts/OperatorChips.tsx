import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Colors } from '../../../constants/colors'
import { CardSystem } from '../../../constants/cardSystem'
import { operatorCardLayout } from '../operatorCardLayout'
import { CardText } from './CardText'

const TEXT_LINE = 16
/** The chip's padding and edge, above and below its text. */
const AROUND_TEXT = 6

interface OperatorChipsProps {
  chips: string[]
  isOnline: boolean
  unavailableLabel: string | null
}

/**
 * One line of chips, always there, so cards in a row are as tall as each other. A chip that does
 * not fit goes to a second line nobody sees, so none is cut in the middle of a word.
 */
export function OperatorChips({ chips, isOnline, unavailableLabel }: OperatorChipsProps) {
  const { fontScale } = useWindowDimensions()
  const height = TEXT_LINE * Math.min(fontScale, CardSystem.maxFontScale) + AROUND_TEXT
  return (
    <View testID="operator-chips" style={[operatorCardLayout.chips, { height }]}>
      {unavailableLabel && (
        <View style={[s.chip, s.muted]}>
          <CardText style={[s.words, s.mutedWords]}>{unavailableLabel}</CardText>
        </View>
      )}
      {isOnline && (
        <View style={[s.chip, s.online]}>
          <LinearGradient
            colors={[Colors.cardTeal22, Colors.paleMintAlpha55]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={s.dot} />
          <CardText style={s.words}>متصل الآن</CardText>
        </View>
      )}
      {chips.map((words) => (
        <View key={words} style={s.chip}>
          <CardText style={s.words}>{words}</CardText>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.cardTeal32,
    backgroundColor: Colors.cardMintSurface,
  },
  online: {
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  muted: {
    borderColor: Colors.cardMutedEdge,
    backgroundColor: Colors.gray100Surface,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.primaryStrong,
  },
  words: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: TEXT_LINE,
    color: Colors.primaryStrong,
  },
  mutedWords: {
    color: Colors.cardIconStrong,
  },
})
