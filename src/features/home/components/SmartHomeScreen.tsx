import React, { useCallback, useRef, useState } from 'react'
import { StatusBar, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router, useIsFocused, useNavigation } from 'expo-router'
import { Colors } from '../../../constants/colors'
import { useAuthStore } from '../../../store/authStore'
import { HomeCategoriesGrid } from '../../../components/home/HomeCategoriesGrid'
import { useGlassSupport } from '../../../components/navigation/glassSupport'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import { HomeFeedList, type HomeFeedListHandle } from './HomeFeedList'

/**
 * The new home, shown only when the server flag is on for this viewer. The
 * header fold, search bar and motion of plan 6.6 come in phase 5; this is the
 * list and its states.
 */
export function SmartHomeScreen() {
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const focused = useIsFocused()
  const glassSupport = useGlassSupport()
  const [section, setSection] = useState<HomeFeedSection>('all')
  const listRef = useRef<HomeFeedListHandle>(null)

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

  return (
    <View style={[s.screen, { paddingTop: insets.top }]} testID="smart-home-screen">
      <StatusBar barStyle="dark-content" />
      <HomeFeedList
        ref={listRef}
        section={section}
        onSectionChange={setSection}
        flagOn
        focused={focused}
        onAddListing={onAddListing}
        onSignIn={onSignIn}
        ListTopComponent={<HomeCategoriesGrid support={glassSupport} />}
      />
    </View>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
})
