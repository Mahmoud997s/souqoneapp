import React, { useRef } from 'react'
import { StyleSheet, Text, type TextInput, View } from 'react-native'
import { PasswordField } from '../../../components/forms/PasswordField'
import { PasswordRequirements } from '../../../components/profile/PasswordRequirements'
import { SecurityInfoBanner } from '../../../components/profile/SecurityInfoBanner'
import { AppButton } from '../../../components/ui/AppButton'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { AuthScreenShell } from '../../auth/components/AuthScreenShell'
import { useChangePassword } from '../hooks/useChangePassword'

type InputRef = React.ComponentRef<typeof TextInput>

export function ChangePasswordPage() {
  const form = useChangePassword()
  const newRef = useRef<InputRef>(null)
  const confirmRef = useRef<InputRef>(null)

  return (
    <AuthScreenShell
      testID="change-password-shell"
      topBarTitle="تغيير كلمة المرور"
      pinnedFooter={
        <AppButton
          testID="change-password-submit-button"
          title="حفظ التغييرات"
          onPress={form.submit}
          loading={form.loading}
        />
      }
    >
      <SecurityInfoBanner />
      <View style={s.body}>
        <Text style={s.heading} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          بيانات كلمة المرور
        </Text>
        <PasswordField
          testID="change-password-current-input"
          surface="card"
          label="كلمة المرور الحالية"
          placeholder="أدخل كلمة المرور الحالية"
          value={form.values.currentPassword}
          onChangeText={form.change('currentPassword')}
          error={form.errors.currentPassword}
          textContentType="password"
          autoComplete="current-password"
          returnKeyType="next"
          onSubmitEditing={() => newRef.current?.focus()}
          maxFontSizeMultiplier={CardSystem.maxFontScale}
        />
        <PasswordField
          ref={newRef}
          testID="change-password-new-input"
          surface="card"
          label="كلمة المرور الجديدة"
          placeholder="أدخل كلمة المرور الجديدة"
          value={form.values.newPassword}
          onChangeText={form.change('newPassword')}
          error={form.errors.newPassword}
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
          maxFontSizeMultiplier={CardSystem.maxFontScale}
        />
        <PasswordRequirements newPassword={form.values.newPassword} confirmPassword={form.values.confirmPassword} />
        <PasswordField
          ref={confirmRef}
          testID="change-password-confirm-input"
          surface="card"
          label="تأكيد كلمة المرور الجديدة"
          placeholder="أعد كتابة كلمة المرور الجديدة"
          value={form.values.confirmPassword}
          onChangeText={form.change('confirmPassword')}
          error={form.errors.confirmPassword}
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={form.submit}
          maxFontSizeMultiplier={CardSystem.maxFontScale}
        />
      </View>
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  body: { width: '100%', gap: Spacing.space3 },
  heading: { ...Typography.body.bold, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
})
