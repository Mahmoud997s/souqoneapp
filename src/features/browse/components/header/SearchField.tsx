import React, { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { RTLTextInput } from '../../../../constants/rtl'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'

interface SearchFieldProps {
  testID: string
  /** The page's own field, the one over a list, or the one in the header that stands over the page. */
  look: 'box' | 'list' | 'pill'
  text: string
  placeholder: string
  onChange: (text: string) => void
  /** The keyboard's search key. */
  onSubmit?: () => void
  onFocusChange?: (isFocused: boolean) => void
  /** Stands in the empty field in the placeholder's place, until it is tapped. */
  hint?: React.ReactNode
  /** At the field's end. */
  children?: React.ReactNode
}

/** The search in the section. Both of the page's fields hold the same words. */
export function SearchField({ testID, look, text, placeholder, onChange, onSubmit, onFocusChange, hint, children }: SearchFieldProps) {
  const [isFocused, setFocused] = useState(false)
  const { height, radius, icon, text: size } = BROWSE.search[look]
  const showsHint = Boolean(hint) && !text && !isFocused
  return (
    <View style={[s.field, { height, borderRadius: radius }, isFocused && s.focused]}>
      <Ionicons name="search-outline" size={icon} color={Colors.cardSecondary} />
      <View style={s.words}>
        <TextInput
          testID={testID}
          style={[s.input, size]}
          hitSlop={BROWSE.touch.pinned}
          value={text}
          onChangeText={onChange}
          onFocus={() => {
            setFocused(true)
            onFocusChange?.(true)
          }}
          onBlur={() => {
            setFocused(false)
            onFocusChange?.(false)
          }}
          onSubmitEditing={onSubmit}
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
          hitSlop={BROWSE.touch.pinned}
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
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  focused: { borderColor: Colors.primaryStrong },
  words: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
  input: {
    flex: 1,
    padding: 0,
    color: Colors.cardTitle,
    ...RTLTextInput,
  },
  clear: { width: BROWSE.search.clear, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
})
