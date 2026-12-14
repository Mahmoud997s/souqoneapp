import React from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'
import { TopBarTokens } from '../../constants/topBarTokens'
import { BrandHeaderLayout } from './BrandHeader'
import { GlassFace } from './GlassFace'
import type { GlassSupport } from './glassSupport'
import { PressHaptics } from '../../utils/pressHaptics'

export interface BrandSearchFieldProps {
  value: string
  onChangeText: (text: string) => void
  onSubmit?: (text: string) => void
  placeholder: string
  glassSupport: GlassSupport
  testID: string
  inputTestID: string
  clearTestID: string
}

const H = BrandHeaderLayout.compactBarHeight
/** The 16 pt clear icon plus this on each side makes a 44 pt touch target. */
const CLEAR_HIT_SLOP = { top: 14, bottom: 14, left: 14, right: 14 }

/**
 * A search field on the brand header: the folded header's search pill (glass
 * face, search icon, 12 pt text) that takes typing, with a clear button.
 */
export const BrandSearchField = React.memo(function BrandSearchField({
  value,
  onChangeText,
  onSubmit,
  placeholder,
  glassSupport,
  testID,
  inputTestID,
  clearTestID,
}: BrandSearchFieldProps) {
  return (
    <View style={s.field} testID={testID}>
      <GlassFace support={glassSupport} radius={H / 2} testID={`${testID}-face`} />
      <Ionicons name="search" size={BrandHeaderLayout.searchIconCompact} color={Colors.primary} style={s.icon} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit ? () => onSubmit(value) : undefined}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        style={s.input}
        textAlign="right"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        maxFontSizeMultiplier={CardSystem.maxFontScale}
        testID={inputTestID}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          onPressIn={PressHaptics.button}
          hitSlop={CLEAR_HIT_SLOP}
          style={s.clear}
          testID={clearTestID}
          accessibilityRole="button"
          accessibilityLabel="مسح البحث"
        >
          <Ionicons name="close-circle" size={TopBarTokens.clearIconSize} color={TopBarTokens.clearIconColor} />
        </Pressable>
      ) : null}
    </View>
  )
})

const s = StyleSheet.create({
  field: {
    height: H,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: BrandHeaderLayout.searchPadding,
    gap: BrandHeaderLayout.searchGap,
  },
  icon: { opacity: TopBarTokens.searchIconOpacity },
  input: {
    flex: 1,
    height: H,
    paddingVertical: 0,
    fontFamily: 'Almarai_400Regular',
    fontSize: BrandHeaderLayout.searchTextCompact,
    color: Colors.slateDark,
    writingDirection: 'rtl',
  },
  clear: { alignItems: 'center', justifyContent: 'center' },
})
