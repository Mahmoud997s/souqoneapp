import { Tabs, useRouter } from 'expo-router'
import React from 'react'
import type { BottomTabBarProps } from 'expo-router/tabs'
import { WhiteBottomBar, type WhiteBarTabId } from '../../src/components/navigation/WhiteBottomBar'
import { postEntryRoute } from '../../src/navigation/listingRoutes'

export function MainTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const router = useRouter()
  const openRoute = state.routes[state.index]

  // The account page is shown without the bar.
  if (openRoute.name === 'profile') return null

  const openTab = (tab: WhiteBarTabId) => {
    const route = state.routes.find(({ name }) => name === tab)
    if (!route) return
    const press = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
    if (route !== openRoute && !press.defaultPrevented) navigateToTab(route.key)
  }

  return <WhiteBottomBar activeTab={openRoute.name} onTabPress={openTab} onAddPress={() => router.push(postEntryRoute())} />
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <MainTabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="post" />
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="profile" />
    </Tabs>
  )
}
