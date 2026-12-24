import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import { useRequireAuth } from '../../../../hooks/useRequireAuth'
import { detailText, softBox } from '../parts/detailTokens'
import { TextButton } from '../parts/TextButton'

/** What a guest sees of a working contract: that there is one, and how to read it. */
export function ContractLocked({ route }: { route: string }) {
  const { requireAuth } = useRequireAuth()
  return (
    <View style={s.box} testID="detail-contract-locked">
      <View style={s.tile}>
        <Ionicons name="lock-closed-outline" size={20} color={Colors.primaryStrong} />
      </View>
      <Text style={detailText.title}>تفاصيل العقد للأعضاء فقط</Text>
      <Text style={s.words}>الدخل الشهري، والمدة المتبقية، وفترة استرداد السعر</Text>
      <TextButton testID="btn-contract-sign-in" label="سجّل الدخول" onPress={() => requireAuth(route, () => {})} />
    </View>
  )
}

const s = StyleSheet.create({
  box: {
    ...softBox,
    alignItems: 'center',
    gap: 4,
    padding: 16,
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  words: { ...detailText.muted, textAlign: 'center' },
})
