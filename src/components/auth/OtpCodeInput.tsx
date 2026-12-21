import { useRef } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { Typography, lineHeightFor } from '../../constants/typography'
import { AUTH_FIELD_LIMITS } from '../../utils/authValidation'
import { normalizeDigits } from '../../utils/digits'
import { AUTH_LAYOUT_THRESHOLDS } from './authLayoutMetrics'

export const OTP_BOX_WIDTH = 46
export const OTP_BOX_HEIGHT = 56
export const OTP_BOX_RADIUS = 10
export const OTP_DIGIT_FONT_SIZE = 22
export const OTP_ROW_EXTRA_BOTTOM_GAP = 6

export interface OtpCodeInputProps {
  digits: string[]
  onChangeDigits: (next: string[]) => void
  error?: string
  disabled?: boolean
  testIDPrefix: string
  accessibilityPrefix: string
  errorTestID?: string
  onCompleteLastDigit?: () => void
}

/**
 * Shared 6-box OTP input (D-515 N19/N20: used by both `verify-email.tsx` and `reset-password.tsx`).
 * Digits are centered both horizontally and vertically with zero vertical/horizontal padding
 * and `includeFontPadding: false` so 22pt digits sit dead-center inside 46x56 boxes.
 */
export function OtpCodeInput({
  digits,
  onChangeDigits,
  error,
  disabled = false,
  testIDPrefix,
  accessibilityPrefix,
  errorTestID,
  onCompleteLastDigit,
}: OtpCodeInputProps) {
  const length = AUTH_FIELD_LIMITS.otpLength
  const inputRefs = useRef<(React.ComponentRef<typeof TextInput> | null)[]>(Array(length).fill(null))

  const handleChange = (val: string, idx: number) => {
    const cleaned = normalizeDigits(val).replace(/[^0-9]/g, '')
    if (cleaned.length > 1) {
      const next = [...digits]
      for (let offset = 0; offset < cleaned.length && idx + offset < length; offset++) {
        next[idx + offset] = cleaned[offset]
      }
      onChangeDigits(next)
      const nextFocus = Math.min(idx + cleaned.length, length - 1)
      inputRefs.current[nextFocus]?.focus()
      if (next.every((d) => d.length === 1)) {
        onCompleteLastDigit?.()
      }
      return
    }

    const digit = cleaned.slice(-1)
    const next = [...digits]
    next[idx] = digit
    onChangeDigits(next)
    if (digit && idx < length - 1) {
      inputRefs.current[idx + 1]?.focus()
    } else if (digit && idx === length - 1) {
      onCompleteLastDigit?.()
    }
  }

  const handleKeyPress = (key: string, idx: number) => {
    if (key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus()
    }
  }

  return (
    <View style={s.wrapper}>
      <View style={s.otpRow} testID={`${testIDPrefix}-row`}>
        {digits.map((digit, i) => (
          <TextInput
            key={i}
            ref={(r) => {
              inputRefs.current[i] = r
            }}
            testID={`${testIDPrefix}-box-${i}`}
            style={[s.otpInput, digit ? s.otpFilled : null, error ? s.otpError : null]}
            value={digit}
            onChangeText={(v) => handleChange(v, i)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, i)}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            editable={!disabled}
            maxLength={length}
            selectTextOnFocus
            accessibilityLabel={`${accessibilityPrefix} ${i + 1}`}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
          />
        ))}
      </View>

      {error ? (
        <Text
          testID={errorTestID ?? `${testIDPrefix}-error-text`}
          style={s.errorTxt}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
        >
          {error}
        </Text>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  wrapper: {
    gap: Spacing.space2,
  },
  otpRow: {
    flexDirection: 'row-reverse',
    gap: Spacing.space2,
    justifyContent: 'center',
    marginBottom: OTP_ROW_EXTRA_BOTTOM_GAP,
  },
  otpInput: {
    flex: 1,
    minWidth: Spacing.touch,
    maxWidth: OTP_BOX_WIDTH,
    height: OTP_BOX_HEIGHT,
    borderRadius: OTP_BOX_RADIUS,
    borderWidth: 1,
    borderColor: Colors.slateBorderStrong,
    backgroundColor: Colors.surface,
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingVertical: 0,
    paddingHorizontal: 0,
    includeFontPadding: false,
    writingDirection: 'ltr',
    fontFamily: Typography.headlineSm.fontFamily,
    fontSize: OTP_DIGIT_FONT_SIZE,
    color: Colors.text,
  },
  otpFilled: {
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.surface,
  },
  otpError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerBg,
  },
  errorTxt: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.error,
    textAlign: 'center',
  },
})
