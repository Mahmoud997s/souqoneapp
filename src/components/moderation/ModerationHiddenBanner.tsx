import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'

export interface ModerationHiddenBannerProps {
  hiddenByModeration?: boolean
  moderationReason?: string | null
}

export const MODERATION_HIDDEN_TITLE_AR = 'مخفي بواسطة الإدارة'

export function ModerationHiddenBanner({
  hiddenByModeration,
  moderationReason,
}: ModerationHiddenBannerProps) {
  if (!hiddenByModeration) {
    return null
  }

  const trimmedReason =
    typeof moderationReason === 'string' && moderationReason.trim().length > 0
      ? moderationReason.trim()
      : null

  return (
    <View style={s.bannerWrap} testID="moderation-hidden-banner" accessibilityRole="alert">
      <View style={s.bannerHeaderRow}>
        <Ionicons name="eye-off-outline" size={18} color={Colors.error} />
        <Text style={s.bannerTitle}>{MODERATION_HIDDEN_TITLE_AR}</Text>
      </View>
      <Text style={s.bannerSubtitle}>
        هذا الإعلان غير ظاهر للمستخدمين الآخرين حالياً.
      </Text>
      {trimmedReason ? (
        <Text style={s.bannerReason} testID="moderation-hidden-reason">
          {`السبب: ${trimmedReason}`}
        </Text>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  bannerWrap: {
    marginHorizontal: Spacing.space4,
    marginTop: Spacing.space2,
    padding: Spacing.space3,
    borderRadius: Radius.lg,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    gap: Spacing.space1,
  },
  bannerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
  },
  bannerTitle: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.dangerDarkText,
    textAlign: 'left',
  },
  bannerSubtitle: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.dangerDarkText,
    textAlign: 'left',
  },
  bannerReason: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.error,
    textAlign: 'left',
    marginTop: 2,
  },
})
