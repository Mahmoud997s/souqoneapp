import React from 'react'
import { CardDesignProvider } from '../../../context/CardDesignContext'
import { useAuthStore } from '../../../store/authStore'
import { homeViewerKey } from '../hooks/homeFeedKeys'
import { useHomeFeedConfig } from '../hooks/useHomeFeedConfig'
import { HomeFeedEventsPump } from '../events/HomeFeedEventsPump'

/**
 * Turns the new card look and the home's events (plan 6.4) on for the viewers
 * the server lets into the smart home (HOME_FEED_V2 flag and allowlist), across
 * the whole app. Until the server answers, or if it fails, cards keep the look
 * everyone has today and no event is collected.
 */
export function SmartHomeCardDesignProvider({ children }: { children: React.ReactNode }) {
  // The look follows what is drawn; events wait for the server's own answer.
  const { enabled, isOff, showNewHome } = useHomeFeedConfig()
  const viewer = homeViewerKey(useAuthStore((s) => s.user?.id))
  return (
    <CardDesignProvider design={showNewHome ? 'v2' : 'legacy'}>
      <HomeFeedEventsPump viewer={viewer} isOn={enabled} isOff={isOff} />
      {children}
    </CardDesignProvider>
  )
}
