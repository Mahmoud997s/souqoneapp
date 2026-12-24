import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { Spacing } from '../../../../constants/spacing'
import { detailText } from './detailTokens'

export interface TextButtonProps {
  testID: string
  label: string
  onPress: () => void
  icon?: React.ComponentProps<typeof Ionicons>['name']
  /** Across the card on a soft ground, not just the words. */
  isWide?: boolean
}

/** A way to see more, or to go somewhere, inside a card. */
export function TextButton({ testID, label, onPress, icon, isWide = false }: TextButtonProps) {
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.button, isWide && s.wide, pressed && s.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={detailText.link}>{label}</Text>
      {icon ? <Ionicons name={icon} size={16} color={Colors.primaryStrong} /> : null}
    </Pressable>
  )
}

const s = StyleSheet.create({
  button: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
  },
  wide: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.cardSoftSurface,
  },
  pressed: { opacity: 0.7 },
})
