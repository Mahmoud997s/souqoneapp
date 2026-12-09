import React from 'react'
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '../../constants/legal'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'
import { toastService } from '../../store/toastStore'

export interface TermsConsentCheckboxProps {
  checked: boolean
  onToggle: (nextChecked: boolean) => void
  error?: string
  disabled?: boolean
  testIDPrefix?: string
  plain?: boolean
}

export function TermsConsentCheckbox({
  checked,
  onToggle,
  error,
  disabled = false,
  testIDPrefix = 'terms-consent',
  plain = false,
}: TermsConsentCheckboxProps) {
  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {
      toastService.show({ kind: 'error', title: 'تعذر فتح الرابط' })
    })
  }

  return (
    <View style={s.wrapper} testID={`${testIDPrefix}-wrapper`}>
      <View
        style={[
          s.row,
          plain ? s.rowPlain : null,
          !plain && error ? s.rowError : null,
        ]}
      >
        <TouchableOpacity
          style={s.checkboxTouch}
          onPress={() => onToggle(!checked)}
          disabled={disabled}
          activeOpacity={0.75}
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled }}
          accessibilityLabel="أوافق على شروط الاستخدام وسياسة الخصوصية"
          testID={`${testIDPrefix}-checkbox`}
        >
          <View
            style={[
              s.box,
              plain ? s.boxPlain : null,
              checked ? s.boxChecked : null,
              error && !checked ? s.boxError : null,
            ]}
          >
            {checked ? <Ionicons name="checkmark" size={plain ? 14 : 16} color={Colors.white} /> : null}
          </View>
        </TouchableOpacity>

        <View style={s.labelBlock}>
          <Text style={s.labelText}>
            أوافق على{' '}
            <Text
              style={s.linkText}
              onPress={() => openUrl(TERMS_OF_SERVICE_URL)}
              accessibilityRole="link"
              testID={`${testIDPrefix}-terms-link`}
            >
              شروط الاستخدام
            </Text>
            {' '}و{' '}
            <Text
              style={s.linkText}
              onPress={() => openUrl(PRIVACY_POLICY_URL)}
              accessibilityRole="link"
              testID={`${testIDPrefix}-privacy-link`}
            >
              سياسة الخصوصية
            </Text>
          </Text>
        </View>
      </View>

      {error ? (
        <Text style={s.errorText} accessibilityRole="alert" testID={`${testIDPrefix}-error`}>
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
    paddingVertical: Spacing.space2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
  },
  rowError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerBg,
  },
  rowPlain: {
    minHeight: Spacing.touch,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: Colors.transparent,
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
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.text,
    textAlign: 'left',
  },
  linkText: {
    fontFamily: 'Almarai_700Bold',
    color: Colors.primaryStrong,
    textDecorationLine: 'underline',
  },
  errorText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.error,
    textAlign: 'left',
    paddingHorizontal: Spacing.space1,
  },
})
