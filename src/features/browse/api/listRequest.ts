import type { AxiosRequestConfig } from 'axios'
import type { QueryKey } from '@tanstack/react-query'
import { TIMEOUT_LIST_SEARCH_MS } from '../../../api/client'
import { deviceIdHeaders } from '../../../services/deviceId'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { parseListEnvelope } from '../../../utils/parseListEnvelope'
import type { BrowseRow } from '../model/section'

export interface PageAsk {
  page: number
  limit: number
  signal: AbortSignal
}

export interface ListPage {
  items: BrowseRow[]
  /** Of the whole list, by the server's count. */
  total: number
  hasMore: boolean
}

/** One question to a section's list: the name of its answer in the cache, and how to read a page of it. */
export interface ListRequest {
  key: QueryKey
  read: (ask: PageAsk) => Promise<ListPage>
}

/**
 * Reads a page of a section's list. The page shows its own errors, so the app's error message stays away.
 * With the phone's id the server counts each guest's requests apart, and not a whole network's together.
 */
export async function readListPage(
  get: (config: AxiosRequestConfig) => Promise<{ data: unknown }>,
  toCard: (row: object) => UnifiedCardItem,
  signal: AbortSignal,
): Promise<ListPage> {
  const answer = await get({
    signal,
    headers: await deviceIdHeaders(),
    timeout: TIMEOUT_LIST_SEARCH_MS,
    skipErrorDialog: true,
  })
  const { items, meta, hasNextPage } = parseListEnvelope<object>(answer.data)
  return { items: items.map(toCard), total: meta?.total ?? items.length, hasMore: hasNextPage }
}
