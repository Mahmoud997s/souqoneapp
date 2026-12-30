import React from 'react'
import { StyleSheet, View } from 'react-native'
import { CardSkeletonList } from '../../../components/cards/CardSkeletonList'
import { LoadFailure } from '../../../components/states/LoadFailure'
import { StateBlock } from '../../../components/states/StateBlock'
import { StateButton } from '../../../components/states/StateButton'
import { Spacing } from '../../../constants/spacing'

interface SellerUnavailableProps {
  isLoading: boolean
  /** The account is closed, hidden or never was. */
  isMissing: boolean
  error: unknown
  onRetry: () => void
  onBack: () => void
}

/** What stands where the seller would: on its way, not there, or not read. */
export function SellerUnavailable({ isLoading, isMissing, error, onRetry, onBack }: SellerUnavailableProps) {
  if (isLoading) {
    return (
      <View style={s.loading} accessibilityRole="progressbar" accessibilityLabel="جارٍ تحميل الملف الشخصي">
        <CardSkeletonList />
      </View>
    )
  }
  return (
    <View style={s.state}>
      {isMissing ? (
        <StateBlock testID="public-profile-missing" art="none" title="الملف الشخصي غير موجود" text="قد يكون الحساب مغلقاً.">
          <StateButton testID="public-profile-missing-back" label="رجوع" onPress={onBack} />
        </StateBlock>
      ) : (
        <LoadFailure testID="public-profile-failed" error={error} title="تعذر تحميل الملف الشخصي" onRetry={onRetry} />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  loading: { paddingHorizontal: Spacing.space4, paddingTop: Spacing.space1 },
  state: { flex: 1, justifyContent: 'center' },
})
