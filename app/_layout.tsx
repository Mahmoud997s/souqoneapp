import React, { useEffect, useState } from 'react'
import { AppState, AppStateStatus, I18nManager, Platform, StatusBar, Text, TextInput } from 'react-native'
import { Stack, useRouter, useSegments, usePathname, useGlobalSearchParams } from 'expo-router'
import { resolveRedirect } from '../src/utils/listing-detail/safeRedirect'
import {
  useFonts,
  Almarai_400Regular,
  Almarai_700Bold,
  Almarai_800ExtraBold,
} from '@expo-google-fonts/almarai'
import * as SplashScreen from 'expo-splash-screen'
import * as Notifications from 'expo-notifications'
import * as Updates from 'expo-updates'
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated'
import { enableFreeze } from 'react-native-screens'
import { QueryClientProvider } from '@tanstack/react-query'
import { SmartHomeCardDesignProvider } from '../src/features/home/components/SmartHomeCardDesignProvider'
import { queryClient } from '../src/api/queryClient'
import { installOnlineManager } from '../src/api/onlineManagerSetup'
import { useAuthStore } from '../src/store/authStore'
import { useBlockedStore } from '../src/store/blockedStore'
import { isChatPushNotification, registerForPushNotifications } from '../src/services/notifications'
import { navigateFromNotification } from '../src/utils/notificationRouter'
import { installNavigationGuard } from '../src/navigation/navigationGuard'
import { listingSheetScreenOptions } from '../src/navigation/listingSheetTransition'
import { usersApi } from '../src/api/users'
import { NavVisibilityProvider } from '../src/context/NavVisibilityContext'
import { GlobalSocketHandler } from '../src/components/GlobalSocketHandler'
import { GlobalToast } from '../src/components/ui/GlobalToast'
import { TermsAcceptanceModal } from '../src/components/moderation'
import { ForceUpdateScreen } from '../src/components/ui/ForceUpdateScreen'
import { useClientContractStore } from '../src/store/clientContractStore'
import { checkClientContractConfig } from '../src/api/appConfig'
import { useTermsGateStore } from '../src/store/termsGateStore'
import { needsTermsAcceptance } from '../src/utils/termsAndContentErrors'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { ChatSyncService } from '../src/services/ChatSyncService'
import { MY_LISTINGS_QUERY_KEY, fetchMyListings } from '../src/hooks/useListings'
import { NOTIFICATIONS_QUERY_KEY, UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY } from '../src/hooks/useProfile'

export { queryClient }

installOnlineManager()

configureReanimatedLogger({ level: ReanimatedLogLevel.warn, strict: false })
enableFreeze(true)
installNavigationGuard()

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [rtlReady, setRtlReady] = useState(I18nManager.isRTL)

  useEffect(() => {
    if (!I18nManager.isRTL) {
      I18nManager.allowRTL(true)
      I18nManager.forceRTL(true)
      Updates.reloadAsync().catch(() => {})
    }
    setRtlReady(true)
  }, [])

  const [fontsLoaded] = useFonts({
    Almarai_400Regular,
    Almarai_700Bold,
    Almarai_800ExtraBold,
  })

  const { user, isLoggedIn, isGuest, isLoading, initialize } = useAuthStore()
  const isBlocked = useBlockedStore((s) => s.isBlocked)
  const upgradeRequired = useClientContractStore((s) => s.upgradeRequired)
  const upgradeMessage = useClientContractStore((s) => s.message)
  const segments = useSegments()
  const router = useRouter()
  const pathname = usePathname()
  const globalParams = useGlobalSearchParams()

  useEffect(() => {
    const currentSegments = segments as readonly string[]
    if (currentSegments[0] === '(auth)') {
      const sub = currentSegments[1]
      if (sub === 'login' || sub === 'register' || sub === 'verify-email') {
        useAuthStore.getState().setActiveAuthScreen?.(sub)
      } else {
        useAuthStore.getState().setActiveAuthScreen?.(null)
      }
    } else {
      useAuthStore.getState().setActiveAuthScreen?.(null)
    }

    const isImageViewerRoute =
      (currentSegments[0] === '(modals)' && currentSegments[1] === 'image-viewer') ||
      pathname === '/image-viewer'
    if (!isImageViewerRoute && typeof StatusBar.setBarStyle === 'function') {
      StatusBar.setBarStyle('dark-content')
    }
  }, [segments, pathname])

  useEffect(() => { 
    initialize()
    ChatSyncService.init(queryClient)
    void checkClientContractConfig()
  }, [])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        void useAuthStore.getState().revalidateSession()
        void checkClientContractConfig()
      }
    })
    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (!isLoggedIn) return
    void queryClient
      .prefetchQuery({
        queryKey: MY_LISTINGS_QUERY_KEY,
        queryFn: fetchMyListings,
        staleTime: 60_000,
      })
      .catch(() => {})
    registerForPushNotifications().then((token) => {
      if (token) {
        usersApi.updatePushToken(token).catch(() => {
          if (__DEV__) console.warn('[Push] Failed to send token')
        })
      }
    })

    const sub1 = Notifications.addNotificationReceivedListener((notification) => {
      if (__DEV__) console.log('[Push] Notification received')
      const data = notification?.request?.content?.data as Record<string, unknown> | undefined
      if (!isChatPushNotification(data)) {
        void queryClient.invalidateQueries({ queryKey: UNREAD_NOTIFICATIONS_COUNT_QUERY_KEY })
        void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY })
      }
    })
    const sub2 = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as any
      navigateFromNotification(data)
    })
    return () => { sub1.remove(); sub2.remove() }
  }, [isLoggedIn])

  useEffect(() => {
    if (isLoading || !fontsLoaded) return
    SplashScreen.hideAsync().catch(() => {})

    const currentSegments = segments as readonly string[]
    const isRoot = currentSegments.length === 0 || currentSegments[0] === 'index'
    if (isRoot) return

    const inAuth = currentSegments[0] === '(auth)'
    const isBlockedScreen = inAuth && currentSegments[1] === 'account-blocked'

    // If blocked, lock user on the blocked screen. Never redirect to main app.
    if (isBlocked) {
      if (!isBlockedScreen) {
        router.replace('/(auth)/account-blocked')
      }
      return
    }

    // If user is on the blocked screen (e.g. before state clears), don't redirect away
    if (isBlockedScreen) {
      return
    }

    if (isLoggedIn && inAuth) {
      if (currentSegments[1] === 'verify-email' || currentSegments[1] === 'register') {
        return // Allow verify-email to display, and allow register to finish its transition
      }
      if (currentSegments[1] === 'login') {
        const rawRedirect = typeof globalParams?.redirect === 'string' ? globalParams.redirect : undefined
        const target = resolveRedirect(rawRedirect, '/(tabs)')
        router.replace(target as any)
        return
      }
      router.replace('/(tabs)')
      return
    }

    if (!isLoggedIn && !isGuest && !inAuth) {
      const { isPublicGuestAllowedRoute, loginRoute } = require('../src/navigation/listingRoutes')
      if (isPublicGuestAllowedRoute(pathname)) {
        useAuthStore.getState().setGuest(true)
        return
      }
      if (pathname && pathname !== '/' && pathname !== '/index' && !pathname.startsWith('/(auth)')) {
        router.replace(loginRoute(pathname))
      } else {
        router.replace(loginRoute())
      }
    }
  }, [isLoggedIn, isGuest, isLoading, fontsLoaded, segments, isBlocked, pathname, globalParams])

  useEffect(() => {
    if (!isLoggedIn || isLoading || isBlocked) return
    const currentSegments = segments as readonly string[]
    if (currentSegments[0] === '(auth)') return
    if (needsTermsAcceptance(user) && user?.currentTermsVersion) {
      useTermsGateStore.getState().openFromStartup(user.currentTermsVersion)
    }
  }, [isLoggedIn, isLoading, isBlocked, segments, user?.termsVersion, user?.currentTermsVersion])

  if (!rtlReady || !fontsLoaded || isLoading) return null

  if (upgradeRequired) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar barStyle="dark-content" />
        <ForceUpdateScreen message={upgradeMessage} />
      </GestureHandlerRootView>
    )
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <QueryClientProvider client={queryClient}>
        <SmartHomeCardDesignProvider>
          <NavVisibilityProvider>
            <BottomSheetModalProvider>
              <GlobalSocketHandler />
              <Stack
                screenOptions={({ route }) => ({
                  headerShown: false,
                  ...listingSheetScreenOptions(route.params),
                })}
              >
                <Stack.Screen
                  name="(modals)"
                  options={{
                    presentation: 'transparentModal',
                    animation: 'slide_from_bottom',
                    gestureEnabled: true,
                  }}
                />
              </Stack>
              <GlobalToast />
              <TermsAcceptanceModal />
            </BottomSheetModalProvider>
          </NavVisibilityProvider>
        </SmartHomeCardDesignProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
