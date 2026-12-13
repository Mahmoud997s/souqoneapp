import { apiClient } from '../../../api/client'
import { getDeviceId } from './deviceId'
import type {
  HomeFeedConfig,
  HomeFeedLocationParams,
  HomeFeedNewCount,
  HomeFeedPage,
  HomeFeedSection,
} from './homeFeedTypes'

export const HOME_FEED_PAGE_LIMIT = 20

/** Decimal places kept from a GPS reading before it is sent: 2 places is about 1.1 km. */
export const FEED_COORDINATE_DECIMALS = 2

/** Rounds a latitude or longitude on the phone, so the exact spot is never sent. */
export function roundFeedCoordinate(value: number): number {
  const f = 10 ** FEED_COORDINATE_DECIMALS
  return Math.round(value * f) / f
}

async function deviceHeaders(): Promise<Record<string, string>> {
  const id = await getDeviceId()
  return id ? { 'X-Device-Id': id } : {}
}

export interface GetHomeFeedParams {
  section: HomeFeedSection
  cursor?: string | null
  limit?: number
  location?: HomeFeedLocationParams
  signal?: AbortSignal
}

/**
 * The home's own calls. Only getConfig runs while the flag is off; the feed
 * and the new-count (with the device id and any place) run only after the
 * server said the new home is on, because the hooks gate them on the flag.
 * This layer sends no events and no search history.
 *
 * Every one skips the global error toast, because the
 * home shows its own states (first-load error, inline error, offline bar).
 */
export const homeFeedApi = {
  /**
   * Is the new home on for this viewer (server flag G15)? Every user makes
   * this call, the old home's users too, so it carries no device id: nothing
   * about the phone is made, kept or sent until the flag is on.
   */
  async getConfig(signal?: AbortSignal): Promise<HomeFeedConfig> {
    const res = await apiClient.get('/home/feed/config', {
      signal,
      skipErrorDialog: true,
    } as any)
    return { enabled: res.data?.enabled === true }
  },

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
      headers: await deviceHeaders(),
      skipErrorDialog: true,
    } as any)
    return res.data as HomeFeedPage
  },

  async getNewCount(section: HomeFeedSection, since: string, signal?: AbortSignal): Promise<HomeFeedNewCount> {
    const res = await apiClient.get('/home/feed/new-count', {
      params: { section, since },
      signal,
      headers: await deviceHeaders(),
      skipErrorDialog: true,
    } as any)
    return res.data as HomeFeedNewCount
  },
}

function errorStatus(error: unknown): number | undefined {
  return (error as any)?.response?.status
}

function errorCode(error: unknown): string | undefined {
  return (error as any)?.response?.data?.code
}

/** 404 HOME_FEED_DISABLED: the server turned the new home off; show the old one. */
export function isHomeFeedDisabled(error: unknown): boolean {
  return errorStatus(error) === 404 && errorCode(error) === 'HOME_FEED_DISABLED'
}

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
  const e = error as any
  if (!e || e.response) return false
  return e.code === 'ERR_NETWORK' || e.code === 'ECONNABORTED' || e.code === 'ETIMEDOUT' || e.message === 'Network Error'
}

export type HomeFeedErrorKind = 'disabled' | 'rate_limited' | 'network' | 'server'

/** One word for the home's error states (plan G35 texts are picked by this). */
export function homeFeedErrorKind(error: unknown): HomeFeedErrorKind {
  if (isHomeFeedDisabled(error)) return 'disabled'
  if (isFeedRateLimited(error)) return 'rate_limited'
  if (isFeedNetworkError(error)) return 'network'
  return 'server'
}
