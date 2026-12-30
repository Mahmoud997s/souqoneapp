import React from 'react'
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

interface ListRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name']
  title: string
  subtitle?: string
  /** Deleting, blocking: the title and its tile are red. */
  danger?: boolean
  /** A number or a short word in a pill before the arrow. */
  value?: number | string
  onPress?: () => void
  /** Makes the row a switch. */
  switchValue?: boolean
  onSwitch?: (value: boolean) => void
  switchDisabled?: boolean
  testID?: string
  valueTestID?: string
  switchTestID?: string
}

function RowTile({ icon, danger }: Pick<ListRowProps, 'icon' | 'danger'>) {
  return (
    <View style={[s.tile, danger && s.tileDanger]}>
      <Ionicons name={icon} size={16} color={danger ? Colors.error : Colors.primaryStrong} />
    </View>
  )
}

/** One line of a settings or account list: its icon, its words, and what it leads to. */
export const ListRow = React.memo(function ListRow({
  icon,
  title,
  subtitle,
  danger,
  value,
  onPress,
  switchValue,
  onSwitch,
  switchDisabled,
  testID,
  valueTestID,
  switchTestID,
}: ListRowProps) {
  const isSwitch = switchValue !== undefined

  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.row, switchDisabled && s.rowOff, pressed && onPress && s.rowPressed]}
      onPress={onPress}
      disabled={!onPress}
      accessible={!isSwitch}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      <RowTile icon={icon} danger={danger} />
      <View style={s.words}>
        <Text style={[s.title, danger && s.titleDanger]} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={s.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value === undefined ? null : (
        <View style={s.pill} testID={valueTestID}>
          <Text style={s.pillText}>{value}</Text>
        </View>
      )}
      {isSwitch ? (
        <Switch
          testID={switchTestID}
          value={switchValue}
          disabled={switchDisabled}
          onValueChange={onSwitch}
          accessibilityLabel={title}
          trackColor={{ false: Colors.slateBorderStrong, true: Colors.primaryStrong }}
          thumbColor={Colors.white}
        />
      ) : onPress ? (
        <Ionicons name="chevron-back" size={16} color={Colors.slateMuted} />
      ) : null}
    </Pressable>
  )
})

/** The place of a row that is still being read. */
export function ListRowSkeleton() {
  return (
    <View style={s.row} testID="list-row-skeleton" accessibilityRole="progressbar">
      <View style={[s.tile, s.bone]} />
      <View style={[s.boneLine, s.bone]} />
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3, minHeight: 56, paddingVertical: Spacing.space2 },
  rowOff: { opacity: 0.6 },
  rowPressed: { opacity: 0.6 },
  tile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.cardMintSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileDanger: { backgroundColor: Colors.errorSoftBg },
  words: { flex: 1 },
  title: { ...Typography.body.bold, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  titleDanger: { color: Colors.error },
  subtitle: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  pill: {
    minWidth: 28,
    alignItems: 'center',
    paddingHorizontal: Spacing.space2,
    borderRadius: 999,
    backgroundColor: Colors.cardMintSurface,
  },
  pillText: { ...Typography.tiny.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
  bone: { backgroundColor: Colors.cardSoftSurface },
  boneLine: { width: '45%', height: 12, borderRadius: 6 },
})
