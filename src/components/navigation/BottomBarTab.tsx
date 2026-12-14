import React, { useCallback, useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewProps, type ViewStyle } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { Typography } from '../../constants/typography'
import { BrandFill, MARBLE_WAVES } from '../ui/BrandFill'
import { PressHaptics } from '../../utils/pressHaptics'

export type IconFamily = 'Ionicons' | 'MaterialCommunityIcons'

const PILL = BottomBarTokens.pillHeight

/** A bar icon from either icon set, white with its shadow on marble. */
export function BottomBarIcon({
  family = 'Ionicons',
  name,
  size,
  onMarble,
}: {
  family?: IconFamily
  name: string
  size: number
  onMarble: boolean
}) {
  const color = onMarble ? BottomBarTokens.activeContent : BottomBarTokens.inactiveContent
  const style: StyleProp<TextStyle> = onMarble ? s.glyph : null
  if (family === 'MaterialCommunityIcons') {
    return <MaterialCommunityIcons name={name as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={size} color={color} style={style} />
  }
  return <Ionicons name={name as React.ComponentProps<typeof Ionicons>['name']} size={size} color={color} style={style} />
}

/** The unread count bubble, on a tab or on the folded circle. */
export function BottomBarBadge({ count, style, testID }: { count: number; style?: StyleProp<ViewStyle>; testID?: string }) {
  return (
    <View style={[s.badge, style]} testID={testID}>
      <Text style={s.badgeText} numberOfLines={1}>
        {formatBadgeCount(count)}
      </Text>
    </View>
  )
}

export function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count)
}

/** The bar's row: the pieces fill it with a thin inset and gap (prototype `.sq-bar-content`). */
export function BottomBarRow({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[s.row, style]} />
}

export interface BottomBarTabProps {
  label?: string
  /** Filled icon for the selected tab, outline at rest. */
  icon: string
  iconOutline: string
  family?: IconFamily
  focused: boolean
  onPress: () => void
  badgeCount?: number
  accessibilityLabel?: string
  testID: string
}

/**
 * One tab of every bottom bar in the app (prototype Dec 14): the selected tab
 * sits on a marble glass pill with a white icon and label; the pill fades in and
 * out, and the icon pops when pressed.
 */
export function BottomBarTab({
  label,
  icon,
  iconOutline,
  family,
  focused,
  onPress,
  badgeCount = 0,
  accessibilityLabel,
  testID,
}: BottomBarTabProps) {
  const scale = useSharedValue(1)
  const pill = useSharedValue(focused ? 1 : 0)
  // The pill's drawing is made the first time the tab is selected, and kept for its fade-out.
  const [hasPill, setHasPill] = useState(focused)
  if (focused && !hasPill) setHasPill(true)

  useEffect(() => {
    pill.value = withTiming(focused ? 1 : 0, { duration: focused ? 180 : 150 })
  }, [focused, pill])

  const pillStyle = useAnimatedStyle(() => ({ opacity: pill.value }))
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

  const handlePress = useCallback(() => {
    scale.value = withSpring(0.78, { damping: 8, stiffness: 300 }, () => {
      scale.value = withSpring(1, { damping: 12, stiffness: 250 })
    })
    onPress()
  }, [onPress, scale])

  const hasUnread = badgeCount > 0
  const name = label ?? accessibilityLabel ?? ''
  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      onPressIn={PressHaptics.tab}
      style={({ pressed }) => [s.tab, pressed && s.pressed]}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={hasUnread ? `${name}، ${formatBadgeCount(badgeCount)} غير مقروءة` : name}
    >
      {hasPill ? (
        <Animated.View testID={`${testID}-pill`} pointerEvents="none" style={[s.pill, pillStyle]}>
          <BrandFill height={PILL} radius={PILL / 2} waves={MARBLE_WAVES} tone="marble" edge="glass" testID={`${testID}-marble`} />
        </Animated.View>
      ) : null}

      <View style={s.iconBox}>
        <Animated.View style={iconStyle}>
          <BottomBarIcon
            family={family}
            name={focused ? icon : iconOutline}
            size={BottomBarTokens.tabIconSize}
            onMarble={focused}
          />
        </Animated.View>
        {hasUnread ? <BottomBarBadge count={badgeCount} style={s.badgeOnTab} testID={`${testID}-badge`} /> : null}
      </View>

      {label ? (
        <Text style={[s.label, focused && s.labelActive]} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    height: BottomBarTokens.expandedHeight,
    alignItems: 'stretch',
    padding: BottomBarTokens.contentInset,
    gap: BottomBarTokens.contentGap,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    borderRadius: PILL / 2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  pill: {
    ...StyleSheet.absoluteFill,
  },
  iconBox: {
    width: 38,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    ...BottomBarTokens.glyphShadow,
  },
  label: {
    fontFamily: Typography.caption.fontFamily,
    fontSize: 9.5,
    lineHeight: 14,
    letterSpacing: 0.1,
    paddingBottom: 1,
    color: BottomBarTokens.inactiveContent,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  labelActive: {
    fontFamily: Typography.labelMd.fontFamily,
    color: BottomBarTokens.activeContent,
    ...BottomBarTokens.glyphShadow,
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: BottomBarTokens.badgeBg,
    borderWidth: 1.5,
    borderColor: BottomBarTokens.activeContent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeOnTab: {
    position: 'absolute',
    top: -2,
    end: -4,
  },
  badgeText: {
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: 10,
    lineHeight: 13,
    color: BottomBarTokens.activeContent,
    textAlign: 'center',
  },
})
