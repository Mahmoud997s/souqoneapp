import { StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { SpecRow } from '../form/types'
import { look } from './look'

/** A section's facts in two columns; a long one takes the whole line. */
export function SpecGrid({ rows }: { rows: readonly SpecRow[] }) {
  return (
    <View style={s.grid}>
      {rows.map((row) => (
        <View key={row.label} style={[s.cell, row.isWide && s.wide]}>
          <Text style={s.label}>{row.label}</Text>
          <Text style={s.value}>{row.value}</Text>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.space2 },
  cell: {
    width: '48.5%',
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardSoftSurface,
  },
  wide: { width: '100%' },
  label: { ...look.words, ...Typography.tiny.regular, color: Colors.cardSecondary },
  value: { ...look.words, ...Typography.label.heavy, color: Colors.cardTitle },
})
