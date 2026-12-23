import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { HomeRow } from '../utils/buildHomeRows'
import { trackFeedEvent } from './feedEventsQueue'
import { createHomeImpressionTracker, feedPositions } from './homeImpressions'
import { useSettledFeedImpressions, type FeedListMeasure } from './settledFeedImpressions'

interface FeedImpressionsOptions {
  getList: () => FeedListMeasure | null
  rows: readonly HomeRow[]
  sessionId: string | null
  /** Listings let go at the top, before the first page still in memory. */
  droppedItems: number
}

/** Counts each card of the home as seen, once per feed session (plan 6.4). */
export function useFeedImpressions({ getList, rows, sessionId, droppedItems }: FeedImpressionsOptions) {
  const [impressions] = useState(() => createHomeImpressionTracker(trackFeedEvent))
  useEffect(() => impressions.setSession(sessionId), [impressions, sessionId])

  const positions = useMemo(() => feedPositions(rows, droppedItems), [rows, droppedItems])
  const positionsRef = useRef(positions)
  positionsRef.current = positions
  const report = useCallback((shown: HomeRow[]) => impressions.setVisibleRows(shown, positionsRef.current), [impressions])

  return { impressions, ...useSettledFeedImpressions(getList, rows, report) }
}
