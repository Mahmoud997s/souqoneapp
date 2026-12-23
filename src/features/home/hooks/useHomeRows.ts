import { useEffect, useMemo } from 'react'
import { FILTERS_ROW, type HomeRow } from '../utils/buildHomeRows'
import { prefetchRowPhotos } from '../utils/prefetchRowPhotos'
import type { useHomeFeed } from './useHomeFeed'
import { useOwnListingRow } from './useOwnListingRow'

interface HomeRowsOptions {
  feed: ReturnType<typeof useHomeFeed>
  /** The parts of the page. */
  moduleRows: readonly HomeRow[]
  removedKeys: ReadonlySet<string>
  /** The page has only its header while its first ads come, or once they failed. */
  isBare: boolean
}

const NO_ROWS: readonly HomeRow[] = []

/** The page under its header, in the drawing's order: the listing just published, the parts, the filters, the feed. */
export function useHomeRows({ feed, moduleRows, removedKeys, isBare }: HomeRowsOptions): readonly HomeRow[] {
  const ownRow = useOwnListingRow(removedKeys)
  const rows = useMemo(
    () => (isBare ? NO_ROWS : [...(ownRow ? [ownRow] : []), ...moduleRows, FILTERS_ROW, ...feed.rows]),
    [isBare, ownRow, moduleRows, feed.rows],
  )
  useEffect(() => prefetchRowPhotos(rows), [rows])
  return rows
}
