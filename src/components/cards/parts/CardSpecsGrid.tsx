import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import type { CardSpec } from '../model/cardModel'
import { CardText } from './CardText'

/** The listing's facts in equal columns, one column for each it has. */
export function CardSpecsGrid({ specs }: { specs: readonly CardSpec[] }) {
  return (
    <View testID="card-specs" style={s.grid}>
      {specs.map(({ icon, label }, index) => (
        <View key={label} style={[s.column, index > 0 && s.divided]}>
          <Ionicons name={icon} size={15} color={Colors.textMuted} />
          <CardText style={s.label}>{label}</CardText>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.cardSoftSurface,
  },
  column: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
  },
  divided: {
    borderStartWidth: 1,
    borderStartColor: Colors.cardSoftDivider,
  },
  label: {
    flexShrink: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 20,
    color: Colors.cardBody,
  },
})
