import React, { memo } from 'react'
import { Linking, StyleSheet, Text, View } from 'react-native'
import { ConsentCheckbox } from '../../../components/forms/ConsentCheckbox'
import { AUTH_COPY } from '../../../constants/authMessages'
import { Colors } from '../../../constants/colors'
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '../../../constants/legal'
import { Spacing } from '../../../constants/spacing'
import { Fonts } from '../../../constants/typography'
import { toastService } from '../../../store/toastStore'

function openPage(url: string) {
  Linking.openURL(url).catch(() => {
    toastService.show({ kind: 'error', title: 'تعذر فتح الرابط' })
  })
}

interface ConsentChecksProps {
  terms: boolean
  age: boolean
  termsError?: string
  ageError?: string
  onToggleTerms: () => void
  onToggleAge: () => void
  disabled?: boolean
  testIDPrefix: string
  /** The terms stand first on the consent page, and the age first on the sign-up form. */
  termsFirst?: boolean
}

/** The two boxes of a new account. */
export const ConsentChecks = memo(function ConsentChecks(props: ConsentChecksProps) {
  const { testIDPrefix, disabled, termsFirst = false } = props
  const termsBox = (
    <ConsentCheckbox
      key="terms"
      testIDPrefix={`${testIDPrefix}-terms`}
      accessibilityLabel="أوافق على شروط الاستخدام وسياسة الخصوصية"
      checked={props.terms}
      onToggle={props.onToggleTerms}
      error={props.termsError}
      disabled={disabled}
    >
      أوافق على{' '}
      <Text
        testID={`${testIDPrefix}-terms-terms-link`}
        style={s.link}
        accessibilityRole="link"
        onPress={() => openPage(TERMS_OF_SERVICE_URL)}
      >
        شروط الاستخدام
      </Text>
      {' '}و{' '}
      <Text
        testID={`${testIDPrefix}-terms-privacy-link`}
        style={s.link}
        accessibilityRole="link"
        onPress={() => openPage(PRIVACY_POLICY_URL)}
      >
        سياسة الخصوصية
      </Text>
    </ConsentCheckbox>
  )
  const ageBox = (
    <ConsentCheckbox
      key="age"
      testIDPrefix={`${testIDPrefix}-age`}
      accessibilityLabel={AUTH_COPY.register.ageCheckboxLabel}
      checked={props.age}
      onToggle={props.onToggleAge}
      error={props.ageError}
      disabled={disabled}
    >
      {AUTH_COPY.register.ageCheckboxLabel}
    </ConsentCheckbox>
  )
  return <View style={s.boxes}>{termsFirst ? [termsBox, ageBox] : [ageBox, termsBox]}</View>
})

const s = StyleSheet.create({
  boxes: { gap: Spacing.space1 },
  link: { fontFamily: Fonts.bold, color: Colors.primaryStrong, textDecorationLine: 'underline' },
})
