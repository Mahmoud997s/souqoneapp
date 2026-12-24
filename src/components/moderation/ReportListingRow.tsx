import React, { useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { loginRoute } from '../../navigation/listingRoutes'
import { useAuthStore } from '../../store/authStore'
import type { ReportableListingModel } from '../../types/moderation.types'
import { ReportSheet } from './ReportSheet'

export interface ReportListingRowProps {
  listingId: string
  targetModel: ReportableListingModel
  redirectPath: string
  isOwner: boolean
  /** Places the row inside another card. */
  style?: StyleProp<ViewStyle>
  label?: string
}

export function ReportListingRow({
  listingId,
  targetModel,
  redirectPath,
  isOwner,
  style,
  label = 'الإبلاغ عن هذا الإعلان',
}: ReportListingRowProps) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const router = useRouter()
  const [sheetVisible, setSheetVisible] = useState(false)

  if (isOwner || !listingId) {
    return null
  }

  const handlePress = () => {
    if (!isLoggedIn) {
      router.push(loginRoute(redirectPath) as Parameters<typeof router.push>[0])
      return
    }
    setSheetVisible(true)
  }

  return (
    <View style={[s.container, style]}>
      <TouchableOpacity
        style={s.button}
        onPress={handlePress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="الإبلاغ عن هذا الإعلان"
        testID="listing-report-btn"
      >
        <Ionicons name="flag-outline" size={18} color={Colors.error} />
        <Text style={s.buttonText}>{label}</Text>
      </TouchableOpacity>

      <ReportSheet
        visible={sheetVisible}
        targetType="LISTING"
        targetId={listingId}
        targetModel={targetModel}
        onClose={() => setSheetVisible(false)}
      />
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.space4,
    marginTop: Spacing.space1,
    marginBottom: Spacing.space1,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    minHeight: Spacing.touch,
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space2,
    borderRadius: Radius.lg,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  buttonText: {
    ...RTLText,
    ...Typography.label.bold,
    color: Colors.error,
    textAlign: 'left',
  },
})
