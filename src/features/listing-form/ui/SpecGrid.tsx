import { StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { SpecRow } from '../form/types'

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
    padding: Spacing.space3,
    borderRadius: Radius.md,
    backgroundColor: Colors.page,
  },
  wide: { width: '100%' },
  label: { ...Typography.tiny.regular, color: Colors.textMuted, textAlign: 'left', writingDirection: 'rtl' },
  value: { ...Typography.small.bold, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
})
