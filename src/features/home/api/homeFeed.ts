import { apiClient } from '../../../api/client'
import { deviceIdHeaders } from './deviceId'
import type { HomeFeedLocationParams, HomeFeedNewCount, HomeFeedPage, HomeFeedSection } from './homeFeedTypes'
import { parseHomeFeedNewCount, parseHomeFeedPage } from './parseHomeFeed'

export const HOME_FEED_PAGE_LIMIT = 20

/** Decimal places kept from a GPS reading before it is sent: 2 places is about 1.1 km. */
export const FEED_COORDINATE_DECIMALS = 2

/** Rounds a latitude or longitude on the phone, so the exact spot is never sent. */
export function roundFeedCoordinate(value: number): number {
  const f = 10 ** FEED_COORDINATE_DECIMALS
  return Math.round(value * f) / f
}

export interface GetHomeFeedParams {
  section: HomeFeedSection
  cursor?: string | null
  limit?: number
  location?: HomeFeedLocationParams
  signal?: AbortSignal
}

/**
 * The home's own calls. They send no events and no search history, and each
 * skips the global error toast, because the home shows its own states
 * (first-load error, inline error, offline bar).
 */
export const homeFeedApi = {
  async getFeed({ section, cursor, limit = HOME_FEED_PAGE_LIMIT, location, signal }: GetHomeFeedParams): Promise<HomeFeedPage> {
    const params: Record<string, string | number> = { section, limit }
    if (cursor) params.cursor = cursor
    if (location && 'wilayaId' in location) params.wilayaId = location.wilayaId
    if (location && 'lat' in location) {
      // Privacy: only a rounded place leaves the phone (about 1 km), enough to pick the wilaya.
      params.lat = roundFeedCoordinate(location.lat)
      params.lng = roundFeedCoordinate(location.lng)
    }
    const res = await apiClient.get('/home/feed', {
      params,
      signal,
      headers: await deviceIdHeaders(),
      skipErrorDialog: true,
    })
    return parseHomeFeedPage(res.data, section)
  },

  async getNewCount(section: HomeFeedSection, since: string, signal?: AbortSignal): Promise<HomeFeedNewCount> {
    const res = await apiClient.get('/home/feed/new-count', {
      params: { section, since },
      signal,
      headers: await deviceIdHeaders(),
      skipErrorDialog: true,
    })
    return parseHomeFeedNewCount(res.data)
  },
}

type ErrorFields = { code?: unknown; message?: unknown; response?: { status?: unknown; data?: { code?: unknown } } }

function fieldsOf(error: unknown): ErrorFields {
  return typeof error === 'object' && error !== null ? error : {}
}

const errorStatus = (error: unknown) => fieldsOf(error).response?.status
const errorCode = (error: unknown) => fieldsOf(error).response?.data?.code

/** 410 FEED_SESSION_EXPIRED or 400 INVALID_CURSOR: start the tab again with no cursor. */
export function isFeedSessionLost(error: unknown): boolean {
  const status = errorStatus(error)
  const code = errorCode(error)
  return (status === 410 && code === 'FEED_SESSION_EXPIRED') || (status === 400 && code === 'INVALID_CURSOR')
}

/** 429: too many requests (guest limit per phone). */
export function isFeedRateLimited(error: unknown): boolean {
  return errorStatus(error) === 429
}

/** No response at all: no connection, timeout or DNS. */
export function isFeedNetworkError(error: unknown): boolean {
  const { response, code, message } = fieldsOf(error)
  if (response) return false
  return code === 'ERR_NETWORK' || code === 'ECONNABORTED' || code === 'ETIMEDOUT' || message === 'Network Error'
}

export type HomeFeedErrorKind = 'rate_limited' | 'network' | 'server'

/** One word for the home's error states (plan G35 texts are picked by this). */
export function homeFeedErrorKind(error: unknown): HomeFeedErrorKind {
  if (isFeedRateLimited(error)) return 'rate_limited'
  if (isFeedNetworkError(error)) return 'network'
  return 'server'
}
