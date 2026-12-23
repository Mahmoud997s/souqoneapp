import React, { useCallback } from 'react'
import { useRouter, type Href } from 'expo-router'
import { WhiteBottomBar, type WhiteBarTabId } from './WhiteBottomBar'

const TAB_ROUTES: Record<WhiteBarTabId, Href> = {
  index: '/(tabs)',
  search: '/(tabs)/search',
  chat: '/(tabs)/chat',
  profile: '/(tabs)/profile',
}

/** The bar on a section's pages. Its add button opens that section's own form. */
export function SectionBottomBar({ onAddPress }: { onAddPress: () => void }) {
  const router = useRouter()

  // The main tabs are already open under the section: going back to them loads no second home.
  const openTab = useCallback((tab: WhiteBarTabId) => router.dismissTo(TAB_ROUTES[tab]), [router])

  return <WhiteBottomBar onTabPress={openTab} onAddPress={onAddPress} />
}
