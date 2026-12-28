import React, { forwardRef, useState } from 'react'
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { InputTypography, Typography } from '../../constants/typography'
import { normalizeDigits } from '../../utils/digits'

const PREFIX = '+968'
const ICON = 18

interface OmaniPhoneFieldProps
  extends Pick<
    TextInputProps,
    'value' | 'maxLength' | 'placeholder' | 'editable' | 'returnKeyType' | 'onSubmitEditing' | 'onFocus' | 'onBlur'
  > {
  onChangeText: (value: string) => void
  label: string
  testID: string
  error?: string
  /** A word beside the label, such as that the field must be filled. */
  badge?: string
  /** A line under the field that says what the number is used for. */
  hint?: string
  trailingAccessory?: React.ReactNode
}

/**
 * An Omani mobile number: the country's code stands on the left of the digits, which are written from the left.
 * In the page's right to left row the first child is the rightmost, so the order here is icon, digits, code.
 */
export const OmaniPhoneField = forwardRef<React.ComponentRef<typeof TextInput>, OmaniPhoneFieldProps>(
  function OmaniPhoneField(
    { label, testID, error, badge, hint, trailingAccessory, onChangeText, onFocus, onBlur, ...input },
    ref,
  ) {
    const [focused, setFocused] = useState(false)
    return (
      <View style={s.field}>
        <View style={s.labelRow}>
          <Text style={s.label} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {label}
          </Text>
          {badge ? (
            <Text style={s.badge} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {badge}
            </Text>
          ) : null}
        </View>

        <View style={[s.box, focused && s.boxFocused, error ? s.boxError : null]}>
          <Ionicons name="call-outline" size={ICON} color={error ? Colors.error : Colors.textMuted} />
          <TextInput
            {...input}
            ref={ref}
            testID={testID}
            style={s.input}
            onChangeText={(text) => onChangeText(normalizeDigits(text))}
            onFocus={(event) => {
              setFocused(true)
              onFocus?.(event)
            }}
            onBlur={(event) => {
              setFocused(false)
              onBlur?.(event)
            }}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            autoCapitalize="none"
            autoCorrect={false}
            placeholderTextColor={Colors.placeholder}
            textAlign="left"
            textAlignVertical="center"
            accessibilityLabel={label}
            maxFontSizeMultiplier={CardSystem.maxFontScale}
          />
          <Text style={s.prefix} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {PREFIX}
          </Text>
          {trailingAccessory}
        </View>

        {error ? (
          <Text
            testID={`${testID}-error`}
            style={s.error}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={CardSystem.maxFontScale}
          >
            {error}
          </Text>
        ) : null}
        {hint ? (
          <Text style={s.hint} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {hint}
          </Text>
        ) : null}
      </View>
    )
  },
)

const s = StyleSheet.create({
  field: { width: '100%', alignSelf: 'stretch', gap: Spacing.space1 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { ...Typography.small.bold, color: Colors.text, textAlign: 'left', writingDirection: 'rtl' },
  badge: {
    ...Typography.micro.bold,
    color: Colors.error,
    backgroundColor: Colors.dangerBg,
    borderColor: Colors.dangerBorder,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 6,
    overflow: 'hidden',
    writingDirection: 'rtl',
  },
  box: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.surface,
  },
  boxFocused: { borderColor: Colors.primary },
  boxError: { borderColor: Colors.error, backgroundColor: Colors.dangerBg },
  input: {
    flex: 1,
    height: Spacing.touch,
    paddingVertical: 0,
    ...InputTypography.body.regular,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'ltr',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  // The code is cut from the digits by a line on its digits' side, which is its right: the start of the row's RTL.
  prefix: {
    ...Typography.small.bold,
    color: Colors.cardTitle,
    writingDirection: 'ltr',
    borderStartWidth: 1,
    borderStartColor: Colors.border,
    paddingStart: Spacing.space3,
  },
  error: { ...Typography.small.bold, color: Colors.error, textAlign: 'left', alignSelf: 'stretch', writingDirection: 'rtl' },
  hint: { ...Typography.tiny.regular, color: Colors.textMuted, textAlign: 'left', alignSelf: 'stretch', writingDirection: 'rtl' },
})
