import React from 'react'
import { CardDesignProvider } from '../../../context/CardDesignContext'
import { useHomeFeedConfig } from '../hooks/useHomeFeedConfig'
import { HomeFeedEventsPump } from '../events/HomeFeedEventsPump'

/**
 * Turns the new card look and the home's events (plan 6.4) on for the viewers
 * the server lets into the smart home (HOME_FEED_V2 flag and allowlist), across
 * the whole app. Until the server answers, or if it fails, cards keep the look
 * everyone has today and no event is collected.
 */
export function SmartHomeCardDesignProvider({ children }: { children: React.ReactNode }) {
  const { enabled } = useHomeFeedConfig()
  return (
    <CardDesignProvider design={enabled ? 'v2' : 'legacy'}>
      <HomeFeedEventsPump enabled={enabled} />
      {children}
    </CardDesignProvider>
  )
}
