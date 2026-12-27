import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE } from '../../browseTokens'
import { rowStyles } from './rowStyles'

const { sheet: SHEET } = BROWSE

export interface ChipOption {
  id: string
  label: string
  isOn: boolean
}

interface ChipsRowProps {
  name: string
  options: readonly ChipOption[]
  onPress: (id: string) => void
}

/** A filter with few answers: all of them, to tap. */
export function ChipsRow({ name, options, onPress }: ChipsRowProps) {
  return (
    <View style={rowStyles.block}>
      <Text style={rowStyles.name} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {name}
      </Text>
      <View style={s.chips}>
        {options.map(({ id, label, isOn }) => (
          <Pressable
            key={id}
            testID={`browse-choice-${id}`}
            style={[s.chip, isOn && s.chipOn]}
            onPress={() => onPress(id)}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={`${name}، ${label}`}
            accessibilityState={{ selected: isOn }}
          >
            <Text style={[s.text, isOn && s.textOn]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    minHeight: SHEET.chip,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: SHEET.chip / 2,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  chipOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong },
  text: { ...SHEET.value, color: Colors.cardBody, writingDirection: 'rtl' },
  textOn: { color: Colors.white },
})
