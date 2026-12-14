import React, { useCallback, useMemo, useRef, useState } from 'react'
import { StatusBar, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router, useIsFocused, useNavigation } from 'expo-router'
import { useAnimatedReaction, useDerivedValue, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { useAuthStore } from '../../../store/authStore'
import { useGlassSupport } from '../../../components/navigation/glassSupport'
import { clampUnreadCount, useUnreadNotificationsCount } from '../../../hooks/useProfile'
import type { HomeCategoryItem } from '../../../constants/homeCategories'
import { HEADER_FOLLOW_SPRING, foldProgress, headerProgress, motionCeiling, tabsOpen } from '../utils/homeHeaderMotion'
import { HomeFeedList, type HomeFeedListHandle } from './HomeFeedList'
import { SmartHomeCategoryCard } from './header/SmartHomeCategoryCard'
import { SmartHomeHeader, headerFullHeight, headerLiveHeight } from './header/SmartHomeHeader'
import type { HomeFeedLocation } from '../api/homeFeedTypes'
import { useHomeLocation } from '../location/useHomeLocation'
import { HomeLocationSheet } from '../location/HomeLocationSheet'
import { useHomeLocationStore } from '../location/homeLocationStore'

/**
 * The new home, shown only when the server flag is on for this viewer: the
 * floating header with its one search bar, the category grid that folds into
 * the header tabs, and the list with all its states.
 */
export interface SmartHomeScreenProps {
  /** The server's own answer (useHomeFeedConfig().enabled): every feed call waits for it. */
  flagOn: boolean
  /**
   * The screen is drawn from the last answer and the server has not answered yet:
   * the list shows its first-open loading shape meanwhile.
   */
  waitingForFlag: boolean
}

export function SmartHomeScreen({ flagOn, waitingForFlag }: SmartHomeScreenProps) {
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const focused = useIsFocused()
  const glassSupport = useGlassSupport()
  const reduceMotion = useReducedMotion()
  const unread = clampUnreadCount(useUnreadNotificationsCount())
  const listRef = useRef<HomeFeedListHandle>(null)

  // D15, G5: the home's one place. The feed waits for it (no second fetch once GPS answers).
  const [serverLocation, setServerLocation] = useState<HomeFeedLocation | null>(null)
  const place = useHomeLocation({ enabled: flagOn, serverLocation })
  const pickedWilayaId = useHomeLocationStore((st) => (st.choice.kind === 'manual' ? st.choice.wilayaId : null))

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
  // The header's live bottom edge, so the new-ads pill stays just under it.
  const insetTop = insets.top
  const headerBottom = useDerivedValue(() =>
    headerLiveHeight(insetTop, headerProgress(motionY.value).bar, tabsOpen(foldProgress(motionY.value, gridHeight.value))),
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

  // A grid tile or header tab opens its section's page, as in the rest of the app.
  const onCategory = useCallback((category: HomeCategoryItem) => {
    router.push(category.route as never)
  }, [])

  const userName = user?.displayName || user?.username || null

  // The same grid element across renders (focus, unread count), so the list keeps its top as is.
  const grid = useMemo(
    () => <SmartHomeCategoryCard motionY={motionY} gridHeight={gridHeight} glassSupport={glassSupport} onPress={onCategory} />,
    [motionY, gridHeight, glassSupport, onCategory],
  )

  return (
    <View style={s.screen} testID="smart-home-screen">
      {/* White status bar text on the brand header while home is on screen; leaving it restores the app's dark text. */}
      {focused ? <StatusBar barStyle="light-content" backgroundColor="transparent" translucent /> : null}
      <HomeFeedList
        ref={listRef}
        section="all"
        flagOn={flagOn && place.ready}
        waitingForFlag={waitingForFlag || (flagOn && !place.ready)}
        location={place.params}
        onServerLocation={setServerLocation}
        focused={focused}
        onAddListing={onAddListing}
        onSignIn={onSignIn}
        scrollY={scrollY}
        topInset={headerFullHeight(insets.top) + 12}
        headerBottom={headerBottom}
        settleHeader={!reduceMotion}
        ListTopComponent={grid}
      />
      <SmartHomeHeader
        motionY={motionY}
        gridHeight={gridHeight}
        insetTop={insets.top}
        userName={userName}
        unreadCount={unread}
        glassSupport={glassSupport}
        onCategoryPress={onCategory}
        onSearchPress={onSearch}
        onChatPress={onChat}
        onBellPress={onBell}
        locationLabel={place.label}
        onLocationPress={place.openChooser}
      />
      <HomeLocationSheet
        mode={place.sheet}
        permission={place.permission}
        usingGps={place.usingGps}
        selectedWilayaId={pickedWilayaId}
        onClose={place.closeSheet}
        onShowChooser={place.showChooser}
        onLocateMe={place.locateMe}
        onPickWilaya={place.pickWilaya}
      />
    </View>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
})
