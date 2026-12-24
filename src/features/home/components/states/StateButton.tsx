import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { createShadow } from '../../../../constants/shadows'
import { Typography } from '../../../../constants/typography'
import { HOME } from '../../homeTokens'

interface StateButtonProps {
  label: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  onPress: () => void
  /** The one that leads out of the state, or a second way. */
  look?: 'main' | 'soft'
  testID: string
}

export function StateButton({ label, icon, onPress, look = 'main', testID }: StateButtonProps) {
  const { box, words, iconColor } = LOOKS[look]
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.button, box, pressed && s.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={17} color={iconColor} />
      <Text style={[s.words, words]} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  button: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: HOME.state.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  main: {
    backgroundColor: Colors.primaryStrong,
    ...createShadow({ color: Colors.shadowBlack, offsetY: 1, opacity: 0.05, radius: 1, elevation: 1 }),
  },
  soft: { borderWidth: 1, borderColor: Colors.homeEdge, backgroundColor: Colors.white },
  pressed: { opacity: 0.8 },
  words: { flexShrink: 1, ...Typography.label.bold, writingDirection: 'rtl' },
  mainWords: { color: Colors.white },
  softWords: { color: Colors.cardTitle },
})

const LOOKS = {
  main: { box: s.main, words: s.mainWords, iconColor: Colors.white },
  soft: { box: s.soft, words: s.softWords, iconColor: Colors.primaryStrong },
} as const
