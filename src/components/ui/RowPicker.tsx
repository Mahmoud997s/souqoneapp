import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { FormTypography, Typography } from '../../constants/typography'
import { FormIcon } from './FormIcon'

export interface RowPickerItem {
  testID: string
  label: string
  /** What was chosen; without it the placeholder stands. */
  value?: string
  placeholder: string
  lead: React.ReactNode
  onPress: () => void
  isDisabled?: boolean
  isLoading?: boolean
}

/** Rows in one box, each opening a list: the words that are chosen under what they are. */
export function RowPicker({ rows, hasError }: { rows: RowPickerItem[]; hasError?: boolean }) {
  return (
    <View style={[s.box, hasError && s.boxError]}>
      {rows.map((row, index) => (
        <Row key={row.testID} row={row} isFirst={index === 0} />
      ))}
    </View>
  )
}

function Row({ row, isFirst }: { row: RowPickerItem; isFirst: boolean }) {
  const { testID, label, value, placeholder, lead, onPress, isDisabled, isLoading } = row
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value || placeholder}`}
      accessibilityState={{ disabled: Boolean(isDisabled) }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [s.row, !isFirst && s.rowLine, isDisabled && s.rowDisabled, pressed && s.rowPressed]}
    >
      <View style={s.lead}>{lead}</View>
      <View style={s.words}>
        <Text style={s.label} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {label}
        </Text>
        <Text style={[s.value, !value && s.placeholder]} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {value || placeholder}
        </Text>
      </View>
      {isLoading ? (
        <ActivityIndicator size="small" color={Colors.primary} />
      ) : (
        <FormIcon name="next" size={18} color={Colors.formIconRest} />
      )}
    </Pressable>
  )
}

const s = StyleSheet.create({
  box: { borderWidth: 1.3, borderColor: Colors.homeEdge, borderRadius: 18, overflow: 'hidden' },
  boxError: { borderColor: Colors.error },
  row: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    paddingHorizontal: 14,
    paddingVertical: Spacing.space2,
    backgroundColor: Colors.surface,
  },
  rowLine: { borderTopWidth: 1, borderTopColor: Colors.cardDivider },
  rowDisabled: { opacity: 0.5 },
  rowPressed: { backgroundColor: Colors.cardMintSurface },
  lead: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardSoftSurface,
  },
  words: { flex: 1, minWidth: 0 },
  label: { ...Typography.tiny.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  value: { ...FormTypography.value.heavy, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  placeholder: { ...FormTypography.value.bold, color: Colors.formPlaceholder },
})
