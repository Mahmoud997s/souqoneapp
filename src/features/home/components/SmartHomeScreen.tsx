import React, { useCallback, useRef, useState } from 'react'
import { StatusBar, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router, useIsFocused, useNavigation } from 'expo-router'
import { useAnimatedReaction, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { useAuthStore } from '../../../store/authStore'
import { useGlassSupport } from '../../../components/navigation/glassSupport'
import { clampUnreadCount, useUnreadNotificationsCount } from '../../../hooks/useProfile'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import { resolveCategoryTap, type SmartHomeCategory } from '../utils/homeCategories'
import { HEADER_FOLLOW_SPRING, motionCeiling } from '../utils/homeHeaderMotion'
import { HomeFeedList, type HomeFeedListHandle } from './HomeFeedList'
import { SmartHomeCategoryGrid } from './header/SmartHomeCategoryGrid'
import { SmartHomeHeader, headerFullHeight } from './header/SmartHomeHeader'

/**
 * The new home, shown only when the server flag is on for this viewer: the
 * floating header with its one search bar, the category grid that folds into
 * the header tabs, and the list with all its states.
 */
export function SmartHomeScreen() {
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const focused = useIsFocused()
  const glassSupport = useGlassSupport()
  const reduceMotion = useReducedMotion()
  const unread = clampUnreadCount(useUnreadNotificationsCount())
  const [section, setSection] = useState<HomeFeedSection>('all')
  const listRef = useRef<HomeFeedListHandle>(null)

  // The header follows the scroll with a short spring (plan 6.6), straight with reduced motion.
  const scrollY = useSharedValue(0)
  const gridHeight = useSharedValue(0)
  const motionY = useSharedValue(0)
  useAnimatedReaction(
    () => Math.min(Math.max(scrollY.value, 0), motionCeiling(gridHeight.value)),
    (y) => {
      motionY.value = reduceMotion ? y : withSpring(y, HEADER_FOLLOW_SPRING)
    },
    [reduceMotion],
  )

  // 14: tapping the home tab while on home goes to the top and refreshes.
  const navigation = useNavigation()
  React.useEffect(() => {
    const unsubscribe = (navigation as any)?.addListener?.('tabPress', () => {
      if (navigation.isFocused?.()) listRef.current?.scrollToTopAndRefresh()
    })
    return typeof unsubscribe === 'function' ? unsubscribe : undefined
  }, [navigation])

  const onAddListing = useCallback(() => {
    const { loginRoute, postEntryRoute } = require('../../../navigation/listingRoutes')
    router.push(user ? postEntryRoute() : loginRoute())
  }, [user])

  const onSignIn = useCallback(() => {
    const { loginRoute } = require('../../../navigation/listingRoutes')
    router.push(loginRoute())
  }, [])

  const onSearch = useCallback(() => {
    router.push('/(tabs)/search')
  }, [])

  const onChat = useCallback(() => {
    if (!user) {
      const { loginRoute } = require('../../../navigation/listingRoutes')
      router.push(loginRoute())
      return
    }
    router.push('/(tabs)/chat')
  }, [user])

  const onBell = useCallback(() => {
    router.push('/profile/notifications')
  }, [])

  const onCategory = useCallback(
    (category: SmartHomeCategory) => {
      const action = resolveCategoryTap(category, section)
      if (action.kind === 'section') setSection(action.section)
      else router.push(action.route as never)
    },
    [section],
  )

  // Prototype: changing section keeps the page where it is, so a section opened
  // for the first time while the grid is folded starts with the header tabs shown.
  const firstOffsetFor = useCallback(
    (leavingY: number) => {
      const folded = motionCeiling(gridHeight.value)
      return leavingY >= folded ? folded : 0
    },
    [gridHeight],
  )

  const userName = user?.displayName || user?.username || null

  return (
    <View style={s.screen} testID="smart-home-screen">
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <HomeFeedList
        ref={listRef}
        section={section}
        flagOn
        focused={focused}
        onAddListing={onAddListing}
        onSignIn={onSignIn}
        scrollY={scrollY}
        topInset={headerFullHeight(insets.top) + 12}
        settleHeader={!reduceMotion}
        firstOffsetFor={firstOffsetFor}
        ListTopComponent={
          <SmartHomeCategoryGrid motionY={motionY} gridHeight={gridHeight} section={section} onPress={onCategory} />
        }
      />
      <SmartHomeHeader
        motionY={motionY}
        gridHeight={gridHeight}
        insetTop={insets.top}
        section={section}
        userName={userName}
        unreadCount={unread}
        glassSupport={glassSupport}
        onCategoryPress={onCategory}
        onSearchPress={onSearch}
        onChatPress={onChat}
        onBellPress={onBell}
      />
    </View>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
})
