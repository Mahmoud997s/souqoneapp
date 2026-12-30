import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { CardAvatar } from '../../../components/ui/CardAvatar'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { BlockedUserItem } from '../../../types/moderation.types'
import { BLOCKED_AVATAR, blockedRowFrame } from './blockedRowFrame'

const BUTTON = 36

interface BlockedUserRowProps {
  user: BlockedUserItem
  /** This account is being unblocked. */
  isBusy: boolean
  isFirst: boolean
  isLast: boolean
  onUnblock: (user: BlockedUserItem) => void
}

export const BlockedUserRow = React.memo(function BlockedUserRow({ user, isBusy, isFirst, isLast, onUnblock }: BlockedUserRowProps) {
  return (
    <View testID={`blocked-user-row-${user.id}`} style={[s.row, isFirst && s.first, isLast && s.last]}>
      <View style={[s.line, !isFirst && s.divided]}>
        <CardAvatar name={user.displayName} uri={user.avatarUrl} size={BLOCKED_AVATAR} testIDPrefix={`blocked-user-${user.id}`} />
        <Text style={s.name} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {user.displayName}
        </Text>
        <Pressable
          testID={`unblock-user-btn-${user.id}`}
          style={({ pressed }) => [s.button, pressed && s.pressed]}
          onPress={() => onUnblock(user)}
          disabled={isBusy}
          hitSlop={Spacing.space1}
          accessibilityRole="button"
          accessibilityLabel={`إلغاء حظر ${user.displayName}`}
          accessibilityState={{ busy: isBusy, disabled: isBusy }}
        >
          {isBusy ? (
            <ActivityIndicator size="small" color={Colors.primaryStrong} />
          ) : (
            <Text style={s.buttonText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              إلغاء الحظر
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  )
})

const s = StyleSheet.create({
  ...blockedRowFrame,
  name: { flex: 1, ...Typography.body.bold, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  button: {
    height: BUTTON,
    minWidth: 96,
    paddingHorizontal: 14,
    borderRadius: BUTTON / 2,
    backgroundColor: Colors.paleMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8 },
  buttonText: { ...Typography.small.heavy, color: Colors.primaryStrong, writingDirection: 'rtl' },
})
