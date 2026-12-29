import React from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { PasswordField } from '../../../components/forms/PasswordField'
import { GoogleButton } from '../../../components/ui/GoogleButton'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { isGoogleSignInAvailable } from '../../../services/googleAuth'
import type { DeletionReauthState, ReauthMethod } from '../hooks/useDeletionReauth'

/** How this account proves itself before it is deleted. Nothing for an account the phrase alone covers. */
export function DeletionReauth({ method, reauth }: { method: ReauthMethod; reauth: DeletionReauthState }) {
  if (method === 'password') {
    return (
      <PasswordField
        testID="delete-account-password-input"
        surface="card"
        label="كلمة المرور"
        placeholder="أدخل كلمة المرور"
        value={reauth.password}
        onChangeText={reauth.setPassword}
        textContentType="password"
        autoComplete="current-password"
        accessibilityHint="مطلوب"
        maxFontSizeMultiplier={CardSystem.maxFontScale}
      />
    )
  }
  if (method === 'google') {
    return reauth.hasGoogle ? <Proved provider="Google" /> : <GoogleProof reauth={reauth} />
  }
  if (method === 'apple') {
    return reauth.hasApple ? <Proved provider="Apple" /> : <AppleProof reauth={reauth} />
  }
  return null
}

function Proved({ provider }: { provider: string }) {
  return (
    <View style={s.note}>
      <Ionicons name="checkmark-circle" size={20} color={Colors.emeraldBright} />
      <Text style={s.noteText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {`تم التأكيد بحساب ${provider}`}
      </Text>
    </View>
  )
}

function GoogleProof({ reauth }: { reauth: DeletionReauthState }) {
  const available = isGoogleSignInAvailable()
  return (
    <View style={s.stack}>
      <GoogleButton
        testID="delete-account-google-btn"
        label="تأكيد بحساب Google"
        isArabic
        onPress={reauth.confirmWithGoogle}
        busy={reauth.busy}
        disabled={!available}
        style={!available && s.off}
      />
      {available ? null : (
        <Text style={s.help} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          التأكيد بحساب Google غير متاح في هذه النسخة، يمكنك طلب الحذف عبر البريد الإلكتروني للدعم
        </Text>
      )}
    </View>
  )
}

function AppleProof({ reauth }: { reauth: DeletionReauthState }) {
  if (reauth.appleUnsupported) {
    return (
      <View style={s.note}>
        <Ionicons name="information-circle-outline" size={20} color={Colors.amberText} />
        <Text testID="apple-unsupported-message" style={s.noteText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          حسابك مسجل باستخدام Apple. لإتمام حذف الحساب، يرجى المتابعة من جهاز iOS أو تعيين كلمة مرور لحسابك أولاً.
        </Text>
      </View>
    )
  }
  return (
    <TouchableOpacity
      testID="delete-account-apple-btn"
      style={s.apple}
      onPress={reauth.confirmWithApple}
      disabled={reauth.busy}
      accessibilityRole="button"
      accessibilityLabel="تأكيد بحساب Apple"
      accessibilityHint="مطلوب"
    >
      {reauth.busy ? (
        <ActivityIndicator size="small" color={Colors.white} />
      ) : (
        <>
          <Ionicons name="logo-apple" size={18} color={Colors.white} />
          <Text style={s.appleText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            تأكيد بحساب Apple
          </Text>
        </>
      )}
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  stack: { gap: Spacing.space2 },
  off: { opacity: 0.5 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.space3 },
  noteText: { flex: 1, ...Typography.label.regular, color: Colors.slateBody, textAlign: 'left', writingDirection: 'rtl' },
  help: { ...Typography.small.regular, color: Colors.slateSecondary, textAlign: 'left', writingDirection: 'rtl' },
  apple: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    borderRadius: Radius.md,
    backgroundColor: Colors.shadowBlack,
  },
  appleText: { ...Typography.label.bold, color: Colors.white, writingDirection: 'rtl' },
})
