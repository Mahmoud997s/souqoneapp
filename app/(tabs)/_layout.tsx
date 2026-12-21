import { Tabs, useRouter } from 'expo-router'
import React, { useCallback } from 'react'
import { StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0]
import { useAuthStore } from '../../src/store/authStore'
import { useChatTabUnreadCount } from '../../src/hooks/useChat'
import { BottomBarTokens } from '../../src/constants/bottomBarTokens'
import { GlassBottomBarShell } from '../../src/components/navigation/GlassBottomBarShell'
import { BottomBarAddButton } from '../../src/components/navigation/BottomBarAddButton'
import {
  BottomBarBadge,
  BottomBarIcon,
  BottomBarRow,
  BottomBarTab,
} from '../../src/components/navigation/BottomBarTab'

const TABS = [
  { name: 'index',   label: 'الرئيسية', icon: 'home',       iconO: 'home-outline'       },
  { name: 'search',  label: 'البحث',    icon: 'search',     iconO: 'search-outline'     },
  { name: 'post',    label: 'أضف',      icon: 'add-circle', iconO: 'add-circle'         },
  { name: 'chat',    label: 'رسائل',    icon: 'chatbubble', iconO: 'chatbubble-outline' },
  { name: 'profile', label: 'حسابي',    icon: 'person',     iconO: 'person-outline'     },
] as const

const ADD_LABEL = 'أضف إعلان'

// ─── Custom Tab Bar ───────────────────────────────────────────────────────────
export function CustomTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { isLoggedIn } = useAuthStore()
  const chatUnreadCount = useChatTabUnreadCount(isLoggedIn)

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

  const collapsedIcon = <BottomBarIcon name={currentMeta.icon} size={BottomBarTokens.collapsedIconSize} onMarble />

  const collapsedBadge = activeRoute?.name === 'chat' && chatUnreadCount > 0 ? (
    <BottomBarBadge count={chatUnreadCount} testID="collapsed-chat-badge" />
  ) : undefined

  return (
    <GlassBottomBarShell
      bottomPad={bottomPad}
      collapsedIcon={collapsedIcon}
      badge={collapsedBadge}
      testID="custom-tab-bar"
    >
      <BottomBarRow>
        {state.routes.map((route: BottomTabBarProps['state']['routes'][number], index: number) => {
          const meta    = TABS[index]
          const focused = state.index === index

          if (route.name === 'post') {
            return <BottomBarAddButton key={route.key} onPress={handlePost} testID="tab-post-fab" label={ADD_LABEL} />
          }

          const onPress = () => {
            if ((route.name === 'chat' || route.name === 'profile') && !isLoggedIn) {
              const { loginRoute } = require('../../src/navigation/listingRoutes')
              router.push(loginRoute()); return
            }
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key)
            }
          }

          return (
            <BottomBarTab
              key={route.key}
              testID={`tab-${meta.name}`}
              label={meta.label}
              icon={meta.icon}
              iconOutline={meta.iconO}
              focused={focused}
              onPress={onPress}
              badgeCount={route.name === 'chat' ? chatUnreadCount : 0}
            />
          )
        })}
      </BottomBarRow>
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
