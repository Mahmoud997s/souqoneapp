import React from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'

export interface ChatBlockedBannerProps {
  blockedByMe: boolean
  insetsBottom: number
  isUnblocking?: boolean
  onUnblock?: () => void
}

export function ChatBlockedBanner({
  blockedByMe,
  insetsBottom,
  isUnblocking = false,
  onUnblock,
}: ChatBlockedBannerProps) {
  const bottomPad = Math.max(insetsBottom, Spacing.space3)

  return (
    <View
      style={[s.container, { paddingBottom: bottomPad }]}
      testID="chat-blocked-banner"
      accessibilityRole="alert"
    >
      <View style={s.card}>
        <View style={s.messageRow}>
          <Ionicons name="ban-outline" size={20} color={Colors.error} />
          <Text style={s.messageText} testID="chat-blocked-banner-text">
            {blockedByMe ? 'قمت بحظر هذا المستخدم' : 'لا يمكنك مراسلة هذا المستخدم'}
          </Text>
        </View>
        {blockedByMe && onUnblock ? (
          <TouchableOpacity
            style={[s.unblockBtn, isUnblocking ? s.unblockBtnDisabled : null]}
            onPress={onUnblock}
            disabled={isUnblocking}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="إلغاء الحظر"
            testID="chat-unblock-btn"
          >
            {isUnblocking ? (
              <ActivityIndicator size="small" color={Colors.primaryStrong} />
            ) : (
              <Text style={s.unblockBtnText}>إلغاء الحظر</Text>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.space4,
    paddingTop: Spacing.space2,
    backgroundColor: Colors.slateTintBg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space3,
    gap: Spacing.space2,
    alignItems: 'center',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
  },
  messageText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.dangerDarkText,
    textAlign: 'center',
  },
  unblockBtn: {
    minHeight: Spacing.touch,
    minWidth: 140,
    paddingHorizontal: Spacing.space4,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.paleMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unblockBtnDisabled: {
    opacity: 0.6,
  },
  unblockBtnText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.primaryStrong,
    textAlign: 'center',
  },
})
