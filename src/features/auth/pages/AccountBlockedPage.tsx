import React, { useCallback, useEffect } from 'react'
import { BackHandler, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { StateBlock } from '../../../components/states/StateBlock'
import { AppButton } from '../../../components/ui/AppButton'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '../../../constants/support'
import { Typography } from '../../../constants/typography'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import { useBlockedStore, type BlockedCode } from '../../../store/blockedStore'
import { formatSuspensionDate } from '../../../utils/formatSuspensionDate'
import { AuthScreenShell } from '../components/AuthScreenShell'

const BACK_TO_SIGN_IN = 'العودة لتسجيل الدخول'
const NO_END_DATE = 'حتى إشعار آخر'

function describeBlock(code: BlockedCode | null, suspendedUntil: string | null) {
  if (code !== 'ACCOUNT_SUSPENDED') {
    return { art: 'none', title: 'تم حظر الحساب', text: 'تم حظر حسابك لمخالفة شروط الاستخدام.' } as const
  }
  const title = 'الحساب موقوف مؤقتاً'
  const until = formatSuspensionDate(suspendedUntil)
  return until === NO_END_DATE
    ? ({ art: 'busy', title, text: 'تم إيقاف حسابك مؤقتاً حتى إشعار آخر.' } as const)
    : ({ art: 'busy', title, text: 'تم إيقاف حسابك مؤقتاً. سيُعاد تفعيله تلقائياً في:', until } as const)
}

export function AccountBlockedPage() {
  const { code, suspendedUntil, clear } = useBlockedStore()
  const logout = useAuthStore((state) => state.logout)
  const block = describeBlock(code, suspendedUntil)

  const returnToSignIn = useCallback(() => {
    clear()
    logout().catch(() => {})
    router.replace(loginRoute())
  }, [clear, logout])

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      returnToSignIn()
      return true
    })
    return () => subscription.remove()
  }, [returnToSignIn])

  return (
    <AuthScreenShell
      testID="account-blocked-shell"
      onBackPress={returnToSignIn}
      contentAlignment="center"
      pinnedFooter={
        <View style={s.footer}>
          <Text style={s.support} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            للمساعدة أو الاستفسار، يمكنك التواصل مع فريق الدعم عبر:
          </Text>
          <Pressable
            onPress={() => Linking.openURL(SUPPORT_MAILTO).catch(() => {})}
            hitSlop={Spacing.space3}
            accessibilityRole="link"
          >
            <Text style={s.email} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {SUPPORT_EMAIL}
            </Text>
          </Pressable>
          <AppButton testID="account-blocked-return-btn" title={BACK_TO_SIGN_IN} onPress={returnToSignIn} style={s.button} />
        </View>
      }
    >
      <View style={s.body}>
        <StateBlock testID="account-blocked-state" art={block.art} title={block.title} text={block.text} />
        {'until' in block ? (
          <View style={s.pill}>
            <Text testID="account-blocked-suspended-date" style={s.pillText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {block.until}
            </Text>
          </View>
        ) : null}
      </View>
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  body: { alignItems: 'center', gap: Spacing.space3 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: Spacing.space1,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.orangeBorder,
    backgroundColor: Colors.orangeBg,
  },
  pillText: { ...Typography.label.bold, color: Colors.warningText, writingDirection: 'rtl' },
  footer: { alignItems: 'center', gap: Spacing.space1 },
  support: { ...Typography.small.regular, color: Colors.slateSecondary, textAlign: 'center', writingDirection: 'rtl' },
  email: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'ltr' },
  button: { alignSelf: 'stretch', marginTop: Spacing.space2 },
})
