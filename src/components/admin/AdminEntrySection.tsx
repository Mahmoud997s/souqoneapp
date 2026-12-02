import React from 'react'
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'
import { useAdminOpenReportCount } from '../../hooks/useAdminModeration'
import { isAdmin, isStaff } from '../../utils/adminRole'

interface AdminEntrySectionProps {
  userRole?: string | null
}

const softShadow = Platform.select({
  ios: {
    shadowColor: Colors.slateHeading,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  android: { elevation: 1.5 },
})

export function AdminEntrySection({ userRole }: AdminEntrySectionProps) {
  if (!isStaff(userRole)) {
    return null
  }
  return <AdminEntrySectionContent admin={isAdmin(userRole)} />
}

function AdminEntrySectionContent({ admin }: { admin: boolean }) {
  const router = useRouter()
  const { data: openCount } = useAdminOpenReportCount(true)

  return (
    <View style={s.sectionWrap} testID="admin-entry-section">
      <Text style={s.sectionHeaderTitle}>الإدارة والإشراف</Text>
      <View style={s.cardGroup}>
        <TouchableOpacity
          style={s.optionRow}
          activeOpacity={0.7}
          onPress={() => router.push('/admin/reports' as never)}
          accessibilityRole="button"
          accessibilityLabel="البلاغات والمراجعة"
          testID="admin-entry-reports-row"
        >
          <View style={s.optionRight}>
            <View style={s.optionIconWrap}>
              <Ionicons name="shield-checkmark-outline" size={18} color={Colors.primary} />
            </View>
            <View style={s.optionTextWrap}>
              <Text style={s.optionTitle} numberOfLines={2}>
                البلاغات والمراجعة
              </Text>
              <Text style={s.optionSubTitle} numberOfLines={2}>
                مراجعة بلاغات المستخدمين واتخاذ القرارات
              </Text>
            </View>
          </View>

          <View style={s.optionLeft}>
            {typeof openCount === 'number' && openCount > 0 ? (
              <View style={s.badgePill} testID="admin-entry-open-count-badge">
                <Text style={s.badgeText}>{openCount}</Text>
              </View>
            ) : null}
            <Ionicons name="chevron-back" size={15} color={Colors.slateMuted} />
          </View>

          {admin ? <View style={s.optionDivider} /> : null}
        </TouchableOpacity>

        {admin ? (
          <TouchableOpacity
            style={s.optionRow}
            activeOpacity={0.7}
            onPress={() => router.push('/admin/banned-terms' as never)}
            accessibilityRole="button"
            accessibilityLabel="إدارة الكلمات المحظورة"
            testID="admin-entry-banned-terms-row"
          >
            <View style={s.optionRight}>
              <View style={s.optionIconWrap}>
                <Ionicons name="ban-outline" size={18} color={Colors.error} />
              </View>
              <View style={s.optionTextWrap}>
                <Text style={s.optionTitle} numberOfLines={2}>
                  الكلمات المحظورة
                </Text>
                <Text style={s.optionSubTitle} numberOfLines={2}>
                  إدارة قائمة الكلمات الممنوعة والمراقَبة
                </Text>
              </View>
            </View>

            <View style={s.optionLeft}>
              <Ionicons name="chevron-back" size={15} color={Colors.slateMuted} />
            </View>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  sectionWrap: {
    marginBottom: 14,
  },
  sectionHeaderTitle: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.slateText,
    marginBottom: 7,
    paddingHorizontal: Spacing.space1,
  },
  cardGroup: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    ...softShadow,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 14,
    minHeight: Spacing.touch,
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    flex: 1,
  },
  optionIconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: Colors.slateSurface,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
    alignItems: 'flex-start',
  },
  optionTitle: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: lineHeightFor(13.5),
    color: Colors.slateDark,
  },
  optionSubTitle: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    color: Colors.slateMuted,
    marginTop: 1,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
  },
  badgePill: {
    minWidth: 28,
    paddingHorizontal: Spacing.space2,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.error,
  },
  optionDivider: {
    position: 'absolute',
    bottom: 0,
    left: 14,
    right: 60,
    height: 1,
    backgroundColor: Colors.slateBorder,
  },
})
