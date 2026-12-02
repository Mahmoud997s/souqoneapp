import React, { useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, useRouter } from 'expo-router'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'
import { loginRoute } from '../../navigation/listingRoutes'
import { useAuthStore } from '../../store/authStore'
import type { ReportableListingModel } from '../../types/moderation.types'
import { ReportSheet } from './ReportSheet'

export interface ReportListingRowProps {
  listingId: string
  targetModel: ReportableListingModel
  redirectPath: string
  isOwner: boolean
}

export function ReportListingRow({
  listingId,
  targetModel,
  redirectPath,
  isOwner,
}: ReportListingRowProps) {
  const isLoggedIn = useAuthStore((s) => Boolean(s?.isLoggedIn || s?.user))
  const [sheetVisible, setSheetVisible] = useState(false)

  let navRouter: Pick<typeof router, 'push'> = router
  try {
    if (typeof useRouter === 'function') {
      const r = useRouter()
      if (r && typeof r.push === 'function') {
        navRouter = r
      }
    }
  } catch {
    // fallback to module router
  }

  if (isOwner || !listingId) {
    return null
  }

  const handlePress = () => {
    if (!isLoggedIn) {
      navRouter.push(loginRoute(redirectPath) as Parameters<typeof router.push>[0])
      return
    }
    setSheetVisible(true)
  }

  return (
    <View style={s.container}>
      <TouchableOpacity
        style={s.button}
        onPress={handlePress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="الإبلاغ عن هذا الإعلان"
        testID="listing-report-btn"
      >
        <Ionicons name="flag-outline" size={18} color={Colors.error} />
        <Text style={s.buttonText}>الإبلاغ عن هذا الإعلان</Text>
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
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.error,
    textAlign: 'left',
  },
})
