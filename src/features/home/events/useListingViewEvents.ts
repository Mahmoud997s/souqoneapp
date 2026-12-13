import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import { homeFeedVia } from '../../../navigation/listingSheetTransition'
import type { HomeFeedEntityType } from '../api/homeFeedTypes'
import { MAX_DWELL_MS, MIN_DWELL_MS, type FeedEventSource } from './feedEventTypes'
import { trackFeedEvent } from './feedEventsQueue'

/**
 * A listing page's events (contract section 7):
 * - open_detail once when the page opens, with where it was opened from
 *   (the home feed, a home strip, or anywhere else).
 * - dwell when the person leaves the page after 10 seconds or more. Only the
 *   time the app was in front counts, so a page left open in the background
 *   does not count as reading it.
 *
 * Nothing leaves the device unless the smart home flag turned the queue on.
 */
export function useListingViewEvents(entityType: HomeFeedEntityType, id: string | undefined): void {
  const params = useLocalSearchParams()
  const source: FeedEventSource = homeFeedVia(params) ?? 'other'

  useEffect(() => {
    if (!id) return
    trackFeedEvent({ type: 'open_detail', entityType, entityId: id, source })
    // Once per listing: the source is fixed for the page that opened it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityType, id])

  useFocusEffect(
    useCallback(() => {
      if (!id) return undefined
      let total = 0
      let since: number | null = AppState.currentState === 'active' ? Date.now() : null
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          if (since === null) since = Date.now()
        } else if (since !== null) {
          total += Date.now() - since
          since = null
        }
      })
      return () => {
        sub.remove()
        if (since !== null) total += Date.now() - since
        if (total >= MIN_DWELL_MS) {
          trackFeedEvent({ type: 'dwell', entityType, entityId: id, dwellMs: Math.min(Math.round(total), MAX_DWELL_MS) })
        }
      }
    }, [entityType, id]),
  )
}
