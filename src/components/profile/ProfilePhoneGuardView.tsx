import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Spacing } from '../../constants/spacing'
import { PROFILE_PHONE_REQUIRED_MESSAGE } from '../../utils/profilePhoneGuard'
import { PageTitle } from '../navigation/PageTitle'
import { StateBlock } from '../states/StateBlock'
import { StateButton } from '../states/StateButton'

const GUARD_TITLE = 'أضف رقم هاتفك الأول'
const GUARD_TEXT = `${PROFILE_PHONE_REQUIRED_MESSAGE}. يظهر رقمك للمشتري فقط عند ضغطه على اتصال أو واتساب.`

interface Props {
  title?: string
  onBack?: () => void
}

/** What a new ad's form shows to a seller who has no phone number yet. */
export function ProfilePhoneGuardView({ title = 'إضافة إعلان', onBack }: Props) {
  const insets = useSafeAreaInsets()
  const goBack = () => (onBack ? onBack() : router.back())

  return (
    <View style={s.root} testID="profile-phone-guard-view">
      <View style={{ paddingTop: insets.top }}>
        <PageTitle title={title} onBack={goBack} />
      </View>
      <ScrollView
        testID="profile-phone-guard-scroll"
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, Spacing.space4) }]}
        showsVerticalScrollIndicator={false}
      >
        <StateBlock testID="profile-phone-guard-state" art="guest" title={GUARD_TITLE} text={GUARD_TEXT}>
          <StateButton testID="guard-back-btn" label="الرجوع" look="soft" onPress={goBack} />
          <StateButton testID="guard-add-phone-btn" label="أضف رقمك" onPress={() => router.push('/profile/edit-profile')} />
        </StateBlock>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingTop: Spacing.space4 },
})
