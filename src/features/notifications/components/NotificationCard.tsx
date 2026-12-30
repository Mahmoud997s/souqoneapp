import React, { useCallback } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { NotificationItem } from '../../../types/api.types'
import { cleanNotificationTitle, notificationLook } from '../model/notificationLook'
import { cardFrame, tileFrame } from './cardFrame'

const DOT = 6

interface NotificationCardProps {
  item: NotificationItem
  /** Worked out by the page, so a card draws again only when its words about the time change. */
  time: string
  onPress: (item: NotificationItem) => void
  onDelete: (id: string) => void
}

/** One notification. A swipe shows its delete. */
export const NotificationCard = React.memo(function NotificationCard({ item, time, onPress, onDelete }: NotificationCardProps) {
  const { icon, tone } = notificationLook(item.type)
  const isError = tone === 'error'

  const renderDelete = useCallback(
    () => (
      <View style={s.swipe}>
        <Pressable
          testID={`notification-delete-${item.id}`}
          style={s.delete}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
            onDelete(item.id)
          }}
          accessibilityRole="button"
          accessibilityLabel="حذف الإشعار"
        >
          <Ionicons name="trash-outline" size={20} color={Colors.error} />
        </Pressable>
      </View>
    ),
    [item.id, onDelete],
  )

  return (
    <ReanimatedSwipeable
      renderRightActions={renderDelete}
      overshootRight={false}
      friction={2}
      rightThreshold={40}
      overshootFriction={8}
      onSwipeableOpen={() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
    >
      <Pressable
        testID={`notification-card-${item.id}`}
        style={[s.card, !item.isRead && s.unread]}
        onPress={() => onPress(item)}
        accessibilityRole="button"
      >
        <View style={[s.tile, isError && s.tileError]}>
          <Ionicons name={icon} size={16} color={isError ? Colors.error : Colors.primaryStrong} />
        </View>
        <View style={s.words}>
          <View style={s.titleRow}>
            {item.isRead ? null : (
              <View testID={`notification-unread-dot-${item.id}`} style={s.dot} accessibilityLabel="غير مقروء" />
            )}
            <Text style={s.title} numberOfLines={2} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {cleanNotificationTitle(item.title)}
            </Text>
          </View>
          <Text style={s.body} numberOfLines={2} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {item.body}
          </Text>
        </View>
        <Text testID={`notification-time-${item.id}`} style={s.time} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {time}
        </Text>
      </Pressable>
    </ReanimatedSwipeable>
  )
})

const s = StyleSheet.create({
  card: cardFrame,
  unread: { borderColor: Colors.unreadEdge, backgroundColor: Colors.unreadSurface },
  tile: {
    ...tileFrame,
    backgroundColor: Colors.paleMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileError: { backgroundColor: Colors.errorSoftBg },
  words: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space1 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: Colors.primary },
  title: { ...Typography.body.bold, flexShrink: 1, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  body: { ...Typography.label.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  time: { ...Typography.tiny.regular, color: Colors.textMuted, writingDirection: 'rtl' },
  swipe: { justifyContent: 'center', paddingStart: Spacing.space2 },
  delete: {
    width: Spacing.touch,
    height: Spacing.touch,
    borderRadius: Spacing.touch / 2,
    backgroundColor: Colors.errorSoftBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
