import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { unreadNumber } from '../../utils/unreadNumber'

const SIZES = {
  /** A section's page. */
  regular: { height: 60, title: Typography.large.heavy },
  /** A form's page, where the fields are what matters. */
  compact: { height: 52, title: Typography.title.heavy },
} as const
const BACK_ICON = 26

interface PageTitleProps {
  /** None on a page whose own drawing says what it is. */
  title?: string
  /** None on a page that nothing led to. */
  onBack?: () => void
  size?: keyof typeof SIZES
  testID?: string
  backTestID?: string
  /** The page's own button, at the far end of the line. */
  action?: React.ReactNode
}

/** A round button beside a page's name, with a count over it when there is one. */
export function PageTitleButton({
  icon,
  label,
  count = 0,
  onPress,
  testID,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  label: string
  count?: number
  onPress: () => void
  testID?: string
}) {
  return (
    <Pressable
      testID={testID}
      style={s.round}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}، ${unreadNumber(count)} غير مقروءة` : label}
    >
      <Ionicons name={icon} size={20} color={Colors.cardTitle} />
      {count > 0 ? (
        <View style={s.badge}>
          <Text style={s.badgeText} maxFontSizeMultiplier={1}>
            {unreadNumber(count)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  )
}

/** A page's first line: the way back and the page's name. */
export function PageTitle({ title, onBack, size = 'regular', testID, backTestID, action }: PageTitleProps) {
  const { height, title: titleText } = SIZES[size]
  return (
    <View testID={testID} style={[s.bar, { height }, !onBack && s.barAlone]}>
      {onBack && (
        <Pressable testID={backTestID} style={s.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="رجوع">
          <Ionicons name="chevron-forward" size={BACK_ICON} color={Colors.cardTitle} />
        </Pressable>
      )}
      {title ? (
        <Text style={[s.title, titleText]} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {title}
        </Text>
      ) : null}
      {action}
    </View>
  )
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2, paddingHorizontal: 10 },
  barAlone: { paddingHorizontal: Spacing.space4 },
  back: { width: Spacing.touch, height: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 3,
    end: 2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { ...Typography.micro.bold, lineHeight: 16, color: Colors.white },
})
