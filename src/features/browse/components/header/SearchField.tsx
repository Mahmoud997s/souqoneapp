import React, { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { RTLTextInput } from '../../../../constants/rtl'
import { InputTypography } from '../../../../constants/typography'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'

const LOOKS = { box: BROWSE.search.box, pill: BROWSE.search.pill } as const

interface SearchFieldProps {
  testID: string
  /** The page's own field, or the one in the header that stands over it. */
  look: keyof typeof LOOKS
  text: string
  placeholder: string
  onChange: (text: string) => void
  /** Stands in the empty field in the placeholder's place, until it is tapped. */
  hint?: React.ReactNode
  /** At the field's end. */
  children?: React.ReactNode
}

/** The search in the section. Both of the page's fields hold the same words. */
export function SearchField({ testID, look, text, placeholder, onChange, hint, children }: SearchFieldProps) {
  const [isFocused, setFocused] = useState(false)
  const { height, radius, icon } = LOOKS[look]
  const showsHint = Boolean(hint) && !text && !isFocused
  return (
    <View style={[s.field, { height, borderRadius: radius }, look === 'box' && isFocused && s.focused]}>
      <Ionicons name="search-outline" size={icon} color={Colors.cardSecondary} />
      <View style={s.words}>
        <TextInput
          testID={testID}
          style={s.input}
          value={text}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={showsHint ? undefined : placeholder}
          placeholderTextColor={Colors.cardSecondary}
          returnKeyType="search"
          autoCorrect={false}
          maxFontSizeMultiplier={CardSystem.maxFontScale}
          accessibilityLabel={T.search}
        />
        {showsHint && hint}
      </View>
      {text !== '' && (
        <Pressable
          testID={`${testID}-clear`}
          style={s.clear}
          onPress={() => onChange('')}
          accessibilityRole="button"
          accessibilityLabel={T.clearSearch}
        >
          <Ionicons name="close" size={18} color={Colors.cardSecondary} />
        </Pressable>
      )}
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  field: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingStart: 16,
    paddingEnd: 4,
    borderWidth: 1.5,
    borderColor: Colors.browseField,
    backgroundColor: Colors.browseField,
  },
  focused: { borderColor: Colors.primaryStrong },
  words: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
  input: {
    flex: 1,
    padding: 0,
    ...InputTypography.lead.regular,
    color: Colors.cardTitle,
    ...RTLTextInput,
  },
  clear: { width: BROWSE.search.clear, height: BROWSE.search.clear, alignItems: 'center', justifyContent: 'center' },
})
