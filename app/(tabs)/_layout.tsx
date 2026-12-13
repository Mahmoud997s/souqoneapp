import { Tabs, useIsFocused, useRouter } from 'expo-router'
import React, { useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated'
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { useAuthStore } from '../../src/store/authStore'
import { useChatTabUnreadCount } from '../../src/hooks/useChat'
import { Colors } from '../../src/constants/colors'
import { Typography } from '../../src/constants/typography'
import { BottomBarTokens } from '../../src/constants/bottomBarTokens'
import { BottomBarAddButton } from '../../src/components/navigation/BottomBarAddButton'
import { GlassBottomBarShell } from '../../src/components/navigation/GlassBottomBarShell'
import { CameraAddButton } from '../../src/components/navigation/camera/CameraAddButton'
import { useHomeFeedConfig } from '../../src/features/home/hooks/useHomeFeedConfig'
import { useAppActive } from '../../src/hooks/useAppActive'

// ─── Design Tokens ──────────────────────────────────────────────────────────
const T = {
  primary:    Colors.primary,
  primaryBg:  BottomBarTokens.activePillBg, // minimal green pale mint for active icon bubble
  accent:     Colors.accent,
  inactive:   Colors.textMuted,
  label:      Colors.text,
  white:      Colors.white,
  border:     Colors.border,
  barBg:      Colors.white,
  badgeBg:    Colors.primaryStrong,
  badgeBorder:Colors.white,
} as const

const BAR_H      = BottomBarTokens.expandedHeight
const ICON_SIZE  = 20
const FONT_ACT   = Typography.labelMd.fontFamily
const FONT_INACT = Typography.caption.fontFamily

const TABS = [
  { name: 'index',   label: 'الرئيسية', icon: 'home'       as const, iconO: 'home-outline'       as const },
  { name: 'search',  label: 'البحث',    icon: 'search'     as const, iconO: 'search-outline'     as const },
  { name: 'post',    label: 'أضف',      icon: 'add-circle' as const, iconO: 'add-circle'         as const },
  { name: 'chat',    label: 'رسائل',    icon: 'chatbubble' as const, iconO: 'chatbubble-outline' as const },
  { name: 'profile', label: 'حسابي',    icon: 'person'     as const, iconO: 'person-outline'     as const },
] as const

/**
 * How the selected tab looks. `mint`: the app's bar, a mint bubble behind the
 * icon and a dot under the label. `solid`: the smart home bar (prototype Dec
 * 12), the whole tab a solid pill with a white icon and label.
 */
type TabItemVariant = 'mint' | 'solid'

const ADD_LABEL = 'أضف إعلان'

// ─── Regular Tab Item ─────────────────────────────────────────────────────────
interface TabItemProps {
  meta: typeof TABS[number]
  focused: boolean
  onPress: () => void
  badgeCount?: number
  variant?: TabItemVariant
}

function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count)
}

function TabItem({ meta, focused, onPress, badgeCount = 0, variant = 'mint' }: TabItemProps) {
  const scale   = useSharedValue(1)
  const dotW    = useSharedValue(focused ? 1 : 0)
  const bgAlpha = useSharedValue(focused ? 1 : 0)

  // Sync animations with focus state
  React.useEffect(() => {
    if (focused && dotW.value < 1) {
      dotW.value    = withSpring(1, { damping: 18, stiffness: 200 })
      bgAlpha.value = withTiming(1, { duration: 180 })
    } else if (!focused && dotW.value > 0) {
      dotW.value    = withTiming(0, { duration: 150 })
      bgAlpha.value = withTiming(0, { duration: 150 })
    }
  }, [focused, dotW, bgAlpha])

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  const bgStyle = useAnimatedStyle(() => ({
    opacity: bgAlpha.value,
    transform: [
      { scale: interpolate(bgAlpha.value, [0, 1], [0.7, 1], Extrapolation.CLAMP) },
    ],
  }))

  // Solid pill: the colour fades in and out, no scale (prototype background-color transition)
  const pillStyle = useAnimatedStyle(() => ({
    opacity: bgAlpha.value,
  }))

  const dotStyle = useAnimatedStyle(() => ({
    width: interpolate(dotW.value, [0, 1], [0, 16], Extrapolation.CLAMP),
    opacity: dotW.value,
  }))

  const handlePress = useCallback(() => {
    scale.value = withSpring(0.78, { damping: 8, stiffness: 300 }, () => {
      scale.value = withSpring(1, { damping: 12, stiffness: 250 })
    })
    onPress()
  }, [onPress])

  const solid = variant === 'solid'
  const iconColor = focused ? (solid ? BottomBarTokens.solidPillContent : T.primary) : T.inactive
  const hasUnread = badgeCount > 0
  const badgeText = hasUnread ? formatBadgeCount(badgeCount) : ''
  const tabAccessibilityLabel = hasUnread
    ? `${meta.label}، ${badgeText} غير مقروءة`
    : meta.label

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.tabItem,
        solid && s.tabItemSolid,
        hovered && !solid && s.tabItemHovered,
        pressed && s.tabItemPressed,
      ]}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={tabAccessibilityLabel}
    >
      {/* Selected solid pill (smart home bar) */}
      {solid && (
        <Animated.View
          testID={`tab-${meta.name}-solid-pill`}
          pointerEvents="none"
          style={[s.solidPill, pillStyle]}
        />
      )}

      {/* Icon + badge */}
      <View style={s.iconContainer}>
        {/* Active bg bubble */}
        {!solid && <Animated.View style={[s.iconBg, bgStyle]} />}

        <Animated.View style={iconAnimStyle}>
          <Ionicons
            name={focused ? meta.icon : meta.iconO}
            size={ICON_SIZE}
            color={iconColor}
          />
        </Animated.View>

        {hasUnread && (
          <View style={s.badge} testID="chat-tab-badge">
            <Text style={s.badgeText} numberOfLines={1}>
              {badgeText}
            </Text>
          </View>
        )}
      </View>

      {/* Label */}
      <Text
        style={[s.label, focused && s.labelActive, focused && solid && s.labelSolid]}
        numberOfLines={1}
      >
        {meta.label}
      </Text>

      {/* Active dot indicator */}
      {!solid && <Animated.View style={[s.dot, dotStyle]} />}
    </Pressable>
  )
}

// ─── Smart home add button ────────────────────────────────────────────────────
/**
 * The camera add button loops only while the bar is on screen (its tabs are
 * the focused screen) and the app is in front (plan P10).
 */
function SmartHomeAddButton({ onPress }: { onPress: () => void }) {
  const onScreen = useIsFocused()
  const appActive = useAppActive()
  return (
    <CameraAddButton
      onPress={onPress}
      testID="tab-post-fab"
      label={ADD_LABEL}
      animate={onScreen && appActive}
    />
  )
}

// ─── Custom Tab Bar ───────────────────────────────────────────────────────────
export function CustomTabBar({ state, navigation, descriptors }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { isLoggedIn } = useAuthStore()
  const chatUnreadCount = useChatTabUnreadCount(isLoggedIn)
  // The smart home's bar follows the home flag, so every other viewer keeps
  // today's bar (each merge reaches everyone by OTA).
  const { enabled: smartHome } = useHomeFeedConfig()
  const variant: TabItemVariant = smartHome ? 'solid' : 'mint'

  const handlePost = useCallback(() => {
    const { loginRoute, postEntryRoute } = require('../../src/navigation/listingRoutes')
    if (!isLoggedIn) {
      router.push(loginRoute('/(modals)/post-category'))
      return
    }
    router.push(postEntryRoute())
  }, [isLoggedIn, router])

  // Dynamically hide tab bar if the focused route explicitly disables it
  const currentDescriptor = descriptors[state.routes[state.index]?.key]
  const tabBarStyle = StyleSheet.flatten(currentDescriptor?.options?.tabBarStyle)
  if (tabBarStyle?.display === 'none') {
    return null
  }

  const bottomPad = insets.bottom > 0 ? insets.bottom : 16

  const activeRoute = state.routes[state.index]
  const currentMeta = TABS[state.index] ?? TABS[0]

  const collapsedIcon = (
    <Ionicons
      name={currentMeta.icon}
      size={BottomBarTokens.collapsedIconSize}
      color={BottomBarTokens.activeIconColor}
    />
  )

  const collapsedBadge = activeRoute?.name === 'chat' && chatUnreadCount > 0 ? (
    <View style={s.collapsedBadge} testID="collapsed-chat-badge">
      <Text style={s.badgeText} numberOfLines={1}>
        {formatBadgeCount(chatUnreadCount)}
      </Text>
    </View>
  ) : undefined

  return (
    <GlassBottomBarShell
      bottomPad={bottomPad}
      collapsedIcon={collapsedIcon}
      badge={collapsedBadge}
      testID="custom-tab-bar"
    >
      <View style={[s.bar, smartHome && s.barSolid]}>
        {state.routes.map((route: BottomTabBarProps['state']['routes'][number], index: number) => {
          const meta    = TABS[index]
          const focused = state.index === index

          if (route.name === 'post') {
            if (smartHome) {
              return <SmartHomeAddButton key={route.key} onPress={handlePost} />
            }
            return (
              <BottomBarAddButton
                key={route.key}
                onPress={handlePost}
                testID="tab-post-fab"
                accessibilityLabel="إضافة إعلان"
              />
            )
          }

          const onPress = () => {
            if ((route.name === 'chat' || route.name === 'profile') && !isLoggedIn) {
              const { loginRoute } = require('../../src/navigation/listingRoutes')
              router.push(loginRoute()); return
            }
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name)
            }
          }

          return (
            <TabItem
              key={route.key}
              meta={meta}
              focused={focused}
              onPress={onPress}
              badgeCount={route.name === 'chat' ? chatUnreadCount : 0}
              variant={variant}
            />
          )
        })}
      </View>
    </GlassBottomBarShell>
  )
}

// ─── Root Layout ──────────────────────────────────────────────────────────────
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tabs.Screen name="index"   options={{ title: 'الرئيسية' }} />
      <Tabs.Screen name="search"  options={{ title: 'البحث'    }} />
      <Tabs.Screen name="post"    options={{ title: 'أضف'      }} />
      <Tabs.Screen name="chat"    options={{ title: 'رسائل'    }} />
      <Tabs.Screen name="profile" options={{ title: 'حسابي', tabBarStyle: { display: 'none' } }} />
    </Tabs>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  // ── Main row ──
  bar: {
    flexDirection: 'row',
    height: BAR_H,
    alignItems: 'center',
    paddingHorizontal: 6,
  },

  // Smart home bar: pills fill the bar with a thin inset (prototype .sq-bar-content)
  barSolid: {
    alignItems: 'stretch',
    paddingHorizontal: BottomBarTokens.solidPillInset,
    paddingVertical: BottomBarTokens.solidPillInset,
    gap: BottomBarTokens.solidPillGap,
  },

  // ── Regular tab item ──
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: BAR_H,
    gap: 1,
    paddingTop: 3,
    paddingBottom: 4,
    borderRadius: 14,
  },
  tabItemSolid: {
    height: '100%',
    paddingTop: 0,
    paddingBottom: 0,
    borderRadius: BAR_H / 2,
  },
  solidPill: {
    ...StyleSheet.absoluteFill,
    borderRadius: BAR_H / 2,
    backgroundColor: BottomBarTokens.solidPillBg,
  },
  tabItemHovered: {
    backgroundColor: T.primaryBg,
  },
  tabItemPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },

  // Icon container holds the bg bubble + icon + badge
  iconContainer: {
    width: 38,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  // Soft bg pill behind active icon
  iconBg: {
    position: 'absolute',
    width: 38,
    height: 26,
    borderRadius: 13,
    backgroundColor: T.primaryBg,
  },

  label: {
    fontFamily: FONT_INACT,
    fontSize: 9.5,
    color: T.inactive,
    letterSpacing: 0.1,
    lineHeight: 14,
    paddingBottom: 1,
  },
  labelActive: {
    fontFamily: FONT_ACT,
    color: T.primary,
  },
  labelSolid: {
    color: BottomBarTokens.solidPillContent,
  },

  // Small pill dot at the bottom
  dot: {
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: T.primary,
  },

  // Unread badge
  badge: {
    position: 'absolute',
    top: -2,
    end: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: T.badgeBg,
    borderWidth: 1.5,
    borderColor: T.badgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: FONT_ACT,
    fontSize: 10,
    lineHeight: 13,
    color: T.white,
    textAlign: 'center',
  },

  // ── Collapsed Circle Badge ──
  collapsedBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: T.badgeBg,
    borderWidth: 1.5,
    borderColor: T.badgeBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
