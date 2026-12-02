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
  variant?: 'banner' | 'badge'
}

export const MODERATION_HIDDEN_TITLE_AR = 'مخفي بواسطة الإدارة'

export function ModerationHiddenBanner({
  hiddenByModeration,
  moderationReason,
  variant = 'banner',
}: ModerationHiddenBannerProps) {
  if (!hiddenByModeration) {
    return null
  }

  const trimmedReason =
    typeof moderationReason === 'string' && moderationReason.trim().length > 0
      ? moderationReason.trim()
      : null

  if (variant === 'badge') {
    return (
      <View style={s.badgeWrap} testID="moderation-hidden-badge">
        <View style={s.badgeHeaderRow}>
          <Ionicons name="eye-off-outline" size={14} color={Colors.dangerDarkText} />
          <Text style={s.badgeTitle}>{MODERATION_HIDDEN_TITLE_AR}</Text>
        </View>
        {trimmedReason ? (
          <Text style={s.badgeReason} numberOfLines={2} testID="moderation-hidden-reason">
            {`السبب: ${trimmedReason}`}
          </Text>
        ) : null}
      </View>
    )
  }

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
  badgeWrap: {
    width: '100%',
    paddingHorizontal: Spacing.space2,
    paddingVertical: Spacing.space2,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    gap: 2,
  },
  badgeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgeTitle: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.dangerDarkText,
    textAlign: 'left',
  },
  badgeReason: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    color: Colors.dangerDarkText,
    textAlign: 'left',
  },
})
