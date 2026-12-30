import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

interface StatItem {
  testID: string
  value: number | string
  label: string
  /** None where the number leads nowhere. */
  onPress?: () => void
}

function Stat({ testID, value, label, onPress }: StatItem) {
  const words = (
    <>
      <Text style={s.value}>{value}</Text>
      <Text style={s.label} numberOfLines={1}>
        {label}
      </Text>
    </>
  )
  const spoken = `${label} ${value}`
  return onPress ? (
    <Pressable testID={testID} style={s.stat} onPress={onPress} accessibilityRole="button" accessibilityLabel={spoken}>
      {words}
    </Pressable>
  ) : (
    <View testID={testID} style={s.stat} accessible accessibilityLabel={spoken}>
      {words}
    </View>
  )
}

/** The few numbers of a person, side by side in one soft box. */
export function StatStrip({ items, testID }: { items: readonly StatItem[]; testID?: string }) {
  return (
    <View testID={testID} style={s.strip}>
      {items.map((item, index) => (
        <React.Fragment key={item.testID}>
          {index > 0 ? <View style={s.divider} /> : null}
          <Stat {...item} />
        </React.Fragment>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardSoftSurface,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    borderRadius: Radius.md,
    paddingVertical: Spacing.space2,
  },
  stat: { flex: 1, alignItems: 'center' },
  value: { ...Typography.lead.heavy, color: Colors.primaryStrong, textAlign: 'center' },
  label: { ...Typography.tiny.bold, color: Colors.cardSecondary, textAlign: 'center', writingDirection: 'rtl' },
  divider: { width: 1, alignSelf: 'stretch', backgroundColor: Colors.homeEdge },
})
