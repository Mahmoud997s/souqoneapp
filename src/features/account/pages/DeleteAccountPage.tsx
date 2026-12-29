import React from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { FloatingArt } from '../../../components/states/FloatingArt'
import { StateBlock } from '../../../components/states/StateBlock'
import { AppButton } from '../../../components/ui/AppButton'
import { AppInput } from '../../../components/ui/AppInput'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { useAccountDeletion } from '../../../hooks/useAccountDeletion'
import { formatDeletionDate } from '../../../utils/formatDeletionDate'
import { AuthScreenShell } from '../../auth/components/AuthScreenShell'
import { ConsequenceList } from '../components/ConsequenceList'
import { DeletionNotice } from '../components/DeletionNotice'
import { DeletionReauth } from '../components/DeletionReauth'
import { useDeleteAccount } from '../hooks/useDeleteAccount'
import { AFTER_DEADLINE, ON_REQUEST } from '../model/deletion'

const EVERY_CONSEQUENCE = [...ON_REQUEST, ...AFTER_DEADLINE]

export function DeleteAccountPage() {
  const account = useDeleteAccount()
  const { cancelling, handleCancelDeletion } = useAccountDeletion()
  const isReady = account.status === 'ready'

  let footer: React.ReactNode
  if (isReady && account.scheduledAt) {
    footer = (
      <AppButton
        testID="delete-account-cancel-btn"
        title="إلغاء طلب الحذف"
        onPress={handleCancelDeletion}
        loading={cancelling}
      />
    )
  } else if (isReady) {
    footer = (
      <AppButton
        testID="delete-account-submit-btn"
        title="حذف حسابي"
        variant="danger"
        icon="trash-outline"
        onPress={account.submit}
        disabled={!account.canSubmit}
        loading={account.submitting}
      />
    )
  }

  return (
    <AuthScreenShell
      testID="delete-account-shell"
      topBarTitle="حذف الحساب"
      contentAlignment={isReady ? 'top' : 'center'}
      pinnedFooter={footer}
    >
      <PageBody account={account} />
    </AuthScreenShell>
  )
}

function PageBody({ account }: { account: ReturnType<typeof useDeleteAccount> }) {
  if (account.status === 'loading') {
    return <ActivityIndicator size="large" color={Colors.primary} />
  }
  if (account.status === 'failed') {
    return (
      <StateBlock
        testID="delete-account-error-state"
        art="server"
        title="تعذر تحميل بيانات الحساب"
        text="تحقق من الاتصال وحاول مرة أخرى"
        isAlert
      >
        <AppButton testID="delete-account-retry-btn" title="إعادة المحاولة" onPress={account.load} style={s.retry} />
      </StateBlock>
    )
  }
  if (account.scheduledAt) {
    return (
      <View style={s.body}>
        <View style={s.art}>
          <FloatingArt kind="busy" icon="trash-can-outline" />
        </View>
        <DeletionNotice
          testID="delete-account-scheduled-row"
          tone="scheduled"
          title="حسابك مجدول للحذف"
          date={formatDeletionDate(account.scheduledAt)}
          text="إعلاناتك ومعلوماتك مخفية حالياً. يمكنك إلغاء الطلب في أي وقت قبل هذا الموعد."
        />
        <SectionTitle text="ماذا سيحدث بعد الموعد" />
        <ConsequenceList testID="delete-account-scheduled-list" items={AFTER_DEADLINE} />
      </View>
    )
  }
  return (
    <View style={s.body}>
      <DeletionNotice
        testID="delete-account-warning-row"
        tone="warning"
        title="حذف الحساب إجراء لا يمكن التراجع عنه بعد انتهاء المهلة"
        text="راجع ما سيحدث قبل المتابعة. يمكنك إلغاء الطلب خلال 5 أيام."
      />
      <SectionTitle text="ماذا سيحدث عند الحذف" />
      <ConsequenceList testID="delete-account-what-happens-list" items={EVERY_CONSEQUENCE} />
      <SectionTitle text="تأكيد الحذف" />
      <DeletionReauth method={account.method} reauth={account.reauth} />
      <View>
        <AppInput
          testID="delete-account-confirm-input"
          surface="card"
          label="اكتب «حذف حسابي» للتأكيد"
          iconRight="trash-outline"
          placeholder="حذف حسابي"
          value={account.confirmation}
          onChangeText={account.setConfirmation}
          onBlur={account.leaveConfirmation}
          error={
            account.phraseRefused
              ? 'العبارة غير مطابقة. يجب كتابة «حذف حسابي» أو «DELETE» للمتابعة.'
              : undefined
          }
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityHint="مطلوب"
          maxFontSizeMultiplier={CardSystem.maxFontScale}
        />
        {account.phraseRefused ? null : (
          <Text style={s.hint} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            يجب كتابة العبارة كما هي للمتابعة
          </Text>
        )}
      </View>
    </View>
  )
}

function SectionTitle({ text }: { text: string }) {
  return (
    <Text style={s.section} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
      {text}
    </Text>
  )
}

const s = StyleSheet.create({
  body: { width: '100%', gap: Spacing.space3 },
  art: { alignSelf: 'center' },
  retry: { flex: 1 },
  section: {
    ...Typography.body.bold,
    color: Colors.cardTitle,
    marginTop: Spacing.space2,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  hint: {
    ...Typography.small.regular,
    color: Colors.slateSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
