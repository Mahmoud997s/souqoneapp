import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import type { CardSpec } from '../model/cardModel'
import { CardText } from './CardText'

/** The listing's facts beside each other in one line. When they do not all fit, the longest is cut the most. */
export function CardSpecsLine({ specs }: { specs: readonly CardSpec[] }) {
  return (
    <View testID="card-specs" style={s.line}>
      {specs.map(({ icon, label, isWarning }) => (
        <View key={label} style={[s.spec, isWarning && s.whole]}>
          <Ionicons name={icon} size={15} color={isWarning ? Colors.cardNoteText : Colors.textMuted} />
          <CardText style={[s.label, isWarning && s.warning]}>{label}</CardText>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  line: {
    flexDirection: 'row',
    gap: 18,
  },
  spec: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  whole: {
    flexShrink: 0,
  },
  label: {
    flexShrink: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 20,
    color: Colors.cardBody,
  },
  warning: {
    fontFamily: 'Almarai_700Bold',
    color: Colors.cardNoteText,
  },
})
