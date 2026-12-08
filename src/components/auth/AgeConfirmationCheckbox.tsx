import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { AUTH_COPY } from '../../constants/authMessages'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { Typography, lineHeightFor } from '../../constants/typography'
import { AUTH_LAYOUT_THRESHOLDS } from './authLayoutMetrics'

export interface AgeConfirmationCheckboxProps {
  checked: boolean
  onToggle: () => void
  error?: string
  disabled?: boolean
  testIDPrefix: string
  /** Surface tone behind the row (`Colors.surface` on Register, `Colors.surfaceAlt` inside OAuth modal, `plain` for borderless row). */
  surfaceVariant?: 'page' | 'modal' | 'plain'
}

/**
 * Reusable 18+ age confirmation checkbox matching `TermsConsentCheckbox` geometry & tokens
 * (shared by `app/(auth)/register.tsx` and `src/components/auth/OAuthTermsModal.tsx`).
 */
export function AgeConfirmationCheckbox({
  checked,
  onToggle,
  error,
  disabled = false,
  testIDPrefix,
  surfaceVariant = 'page',
}: AgeConfirmationCheckboxProps) {
  return (
    <View style={s.wrapper} testID={`${testIDPrefix}-wrapper`}>
      <TouchableOpacity
        style={[
          s.row,
          surfaceVariant === 'plain'
            ? s.rowPlain
            : surfaceVariant === 'modal'
              ? s.rowModal
              : s.rowPage,
          surfaceVariant !== 'plain' && error ? s.rowError : null,
        ]}
        onPress={onToggle}
        disabled={disabled}
        activeOpacity={0.75}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        accessibilityLabel={AUTH_COPY.register.ageCheckboxLabel}
        testID={`${testIDPrefix}-checkbox`}
      >
        <View style={s.checkboxTouch}>
          <View
            style={[
              s.box,
              surfaceVariant === 'plain' ? s.boxPlain : null,
              checked ? s.boxChecked : null,
              error && !checked ? s.boxError : null,
            ]}
          >
            {checked ? (
              <Ionicons
                name="checkmark"
                size={surfaceVariant === 'plain' ? 14 : 16}
                color={Colors.white}
              />
            ) : null}
          </View>
        </View>
        <View style={s.labelBlock}>
          <Text
            style={s.labelText}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
          >
            {AUTH_COPY.register.ageCheckboxLabel}
          </Text>
        </View>
      </TouchableOpacity>
      {error ? (
        <Text
          style={s.errorText}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          testID={`${testIDPrefix}-error`}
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
    gap: Spacing.space1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rowPage: {
    paddingVertical: Spacing.space1,
    backgroundColor: Colors.surface,
  },
  rowModal: {
    paddingVertical: Spacing.space2,
    backgroundColor: Colors.surfaceAlt,
  },
  rowPlain: {
    minHeight: Spacing.touch,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: Colors.transparent,
  },
  rowError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerBg,
  },
  checkboxTouch: {
    minWidth: Spacing.touch,
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: Radius.sm,
    borderWidth: 2,
    borderColor: Colors.slateMuted,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxPlain: {
    width: 20,
    height: 20,
  },
  boxChecked: {
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.primaryStrong,
  },
  boxError: {
    borderColor: Colors.error,
  },
  labelBlock: {
    flex: 1,
  },
  labelText: {
    ...RTLText,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.text,
    textAlign: 'left',
  },
  errorText: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.error,
    textAlign: 'left',
    paddingHorizontal: Spacing.space1,
  },
})
