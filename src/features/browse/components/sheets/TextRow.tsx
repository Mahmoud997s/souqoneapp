import React, { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { InputTypography } from '../../../../constants/typography'
import { rowStyles } from './rowStyles'

interface TextRowProps {
  testID: string
  name: string
  /** What an answer looks like, in the empty field. */
  example: string
  value: string
  onChange: (text: string) => void
}

/** A filter the reader writes: a number or a code, from left to right. */
export function TextRow({ testID, name, example, value, onChange }: TextRowProps) {
  const [isFocused, setFocused] = useState(false)
  return (
    <View style={rowStyles.block}>
      <Text style={rowStyles.name} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {name}
      </Text>
      <TextInput
        testID={testID}
        style={[s.field, isFocused && s.focused]}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={example}
        placeholderTextColor={Colors.slateMuted}
        returnKeyType="done"
        autoCorrect={false}
        autoCapitalize="characters"
        maxFontSizeMultiplier={CardSystem.maxFontScale}
        accessibilityLabel={name}
      />
    </View>
  )
}

const s = StyleSheet.create({
  field: {
    height: 48,
    marginTop: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
    ...InputTypography.body.regular,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  focused: { borderColor: Colors.primaryStrong },
})
