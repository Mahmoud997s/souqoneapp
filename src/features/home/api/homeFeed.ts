import { apiClient } from '../../../api/client'
import { getApiErrorCode, getApiErrorStatus } from '../../../utils/apiError'
import { fieldsOf } from '../../../utils/fields'
import { deviceIdHeaders } from '../../../services/deviceId'
import { roundCoordinate } from '../../../services/location/roundCoordinate'
import type { HomeFeedLocationParams, HomeFeedNewCount, HomeFeedPage, HomeFeedSection } from './homeFeedTypes'
import { parseHomeFeedNewCount, parseHomeFeedPage } from './parseHomeFeed'

export const HOME_FEED_PAGE_LIMIT = 20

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
      params.lat = roundCoordinate(location.lat)
      params.lng = roundCoordinate(location.lng)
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

/** 410 FEED_SESSION_EXPIRED or 400 INVALID_CURSOR: start the tab again with no cursor. */
export function isFeedSessionLost(error: unknown): boolean {
  const status = getApiErrorStatus(error)
  const code = getApiErrorCode(error)
  return (status === 410 && code === 'FEED_SESSION_EXPIRED') || (status === 400 && code === 'INVALID_CURSOR')
}

/** 429: too many requests (guest limit per phone). */
export function isFeedRateLimited(error: unknown): boolean {
  return getApiErrorStatus(error) === 429
}

/** No response at all: no connection, timeout or DNS. */
export function isFeedNetworkError(error: unknown): boolean {
  const { response, code, message } = fieldsOf(error)
  if (response) return false
  return code === 'ERR_NETWORK' || code === 'ECONNABORTED' || code === 'ETIMEDOUT' || message === 'Network Error'
}

export type HomeFeedErrorKind = 'rate_limited' | 'network' | 'server'

/** One word for the home's error states. */
export function homeFeedErrorKind(error: unknown): HomeFeedErrorKind {
  if (isFeedRateLimited(error)) return 'rate_limited'
  if (isFeedNetworkError(error)) return 'network'
  return 'server'
}
