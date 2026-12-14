import React, { useCallback } from 'react'
import { StatusBar } from 'react-native'
import { router, useIsFocused } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { SharedValue } from 'react-native-reanimated'
import { clampUnreadCount, useUnreadNotificationsCount } from '../../hooks/useProfile'
import type { GlassSupport } from './glassSupport'
import { BrandHeader, BrandHeaderButton, useHeaderMotion } from './BrandHeader'

export interface SectionHeaderProps {
  /** The page's scroll (useScrollAwareNav). */
  scrollY: SharedValue<number>
  glassSupport: GlassSupport
  title: string
  subtitle: string
  searchPlaceholder: string
  onSearchPress: () => void
  onBackPress: () => void
  onBellPress: () => void
}

/**
 * A section landing page's header (cars, buses, parts, equipment, services): the
 * home's brand header with the back button in the logo's place and the
 * section's own title and search. Place the page content at headerContentTop.
 */
export function SectionHeader({
  scrollY,
  glassSupport,
  title,
  subtitle,
  searchPlaceholder,
  onSearchPress,
  onBackPress,
  onBellPress,
}: SectionHeaderProps) {
  const insets = useSafeAreaInsets()
  const focused = useIsFocused()
  const motionY = useHeaderMotion(scrollY)
  const unread = clampUnreadCount(useUnreadNotificationsCount())
  const onChat = useCallback(() => router.push('/(tabs)/chat'), [])

  return (
    <>
      {/* White status bar text on the brand header while the page is on screen, as on home. */}
      {focused ? <StatusBar barStyle="light-content" backgroundColor="transparent" translucent /> : null}
      <BrandHeader
        testID="section"
        motionY={motionY}
        insetTop={insets.top}
        glassSupport={glassSupport}
        leading={
          <BrandHeaderButton
            testID="section-back-btn"
            label="رجوع"
            icon="arrow-forward-outline"
            glassSupport={glassSupport}
            onPress={onBackPress}
          />
        }
        title={title}
        subtitle={subtitle}
        searchPlaceholder={searchPlaceholder}
        onSearchPress={onSearchPress}
        unreadCount={unread}
        onChatPress={onChat}
        onBellPress={onBellPress}
      />
    </>
  )
}
