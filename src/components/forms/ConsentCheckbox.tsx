import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

const BOX = 22
const CHECK_ICON = 14

interface ConsentCheckboxProps {
  checked: boolean
  onToggle: () => void
  /** What a screen reader says for the box. */
  accessibilityLabel: string
  error?: string
  disabled?: boolean
  testIDPrefix: string
  /** The words beside the box. They may hold links. */
  children: React.ReactNode
}

/** A box to tick, its words, and what is said when it was left empty. */
export function ConsentCheckbox({
  checked,
  onToggle,
  accessibilityLabel,
  error,
  disabled = false,
  testIDPrefix,
  children,
}: ConsentCheckboxProps) {
  return (
    <View style={s.row}>
      <TouchableOpacity
        testID={`${testIDPrefix}-checkbox`}
        style={s.touch}
        onPress={onToggle}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={accessibilityLabel}
      >
        <View style={[s.box, error ? s.boxError : null, checked && s.boxChecked]}>
          {checked ? <Ionicons name="checkmark" size={CHECK_ICON} color={Colors.white} /> : null}
        </View>
      </TouchableOpacity>
      <View style={s.words}>
        <Text style={s.label} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {children}
        </Text>
        {error ? (
          <Text
            testID={`${testIDPrefix}-error`}
            style={s.error}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={CardSystem.maxFontScale}
          >
            {error}
          </Text>
        ) : null}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.space1 },
  touch: { width: Spacing.touch, height: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: Radius.sm,
    borderWidth: 2,
    borderColor: Colors.slateMuted,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxError: { borderColor: Colors.error },
  boxChecked: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong },
  // The words start level with the middle of the box's touch area.
  words: { flex: 1, paddingTop: Spacing.space3 },
  label: { ...Typography.small.regular, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  error: { ...Typography.small.bold, color: Colors.error, textAlign: 'left', writingDirection: 'rtl' },
})
