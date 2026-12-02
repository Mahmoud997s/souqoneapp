import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { AppHeader } from '../ui/AppHeader'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'

interface AdminGuardViewProps {
  title?: string
  message?: string
}

export function AdminGuardView({
  title = 'لوحة الإدارة',
  message = 'هذه الصفحة مخصصة لفريق الإدارة والإشراف فقط.',
}: AdminGuardViewProps) {
  const router = useRouter()

  return (
    <View style={s.root} testID="admin-unauthorized-view">
      <AppHeader title={title} showBack />
      <View style={s.center}>
        <View style={s.iconWrap}>
          <Ionicons name="lock-closed-outline" size={34} color={Colors.error} />
        </View>
        <Text style={s.title} accessibilityRole="alert" testID="admin-unauthorized-title">
          غير مصرح
        </Text>
        <Text style={s.subtitle}>{message}</Text>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="العودة"
          testID="admin-unauthorized-back-btn"
        >
          <Text style={s.backBtnText}>العودة</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.space6,
    gap: Spacing.space3,
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: Radius.pill,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 20,
    lineHeight: lineHeightFor(20),
    color: Colors.text,
    textAlign: 'center',
  },
  subtitle: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.textMuted,
    textAlign: 'center',
  },
  backBtn: {
    marginTop: Spacing.space2,
    minHeight: Spacing.touch,
    minWidth: 140,
    paddingHorizontal: Spacing.space5,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.white,
    writingDirection: 'rtl',
  },
})
