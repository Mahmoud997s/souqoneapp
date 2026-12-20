import type { Href } from 'expo-router'
import { isSafeInternalPath } from '../utils/listing-detail/safeRedirect'

/**
 * Smart home plan 6.6: a listing opened from the home feed rises from the bottom
 * and closes the same way, with a swipe down to close on iOS. The home marks its
 * pushes with `via=home`; every other way into a listing keeps the usual slide.
 */
export const LISTING_SHEET_VIA = 'home'
/** A listing opened from one of the home's strips (sliders). Same sheet, its own source for events. */
export const LISTING_SHEET_VIA_STRIP = 'home_strip'

export type HomeFeedVia = typeof LISTING_SHEET_VIA | typeof LISTING_SHEET_VIA_STRIP

const HOME_VIAS: readonly unknown[] = [LISTING_SHEET_VIA, LISTING_SHEET_VIA_STRIP]

type RouteParams = { via?: unknown; params?: unknown } | undefined | null

/** Marks a listing route pushed from the home feed. */
export function viaHomeFeed(href: Href, via: HomeFeedVia = LISTING_SHEET_VIA): Href {
  if (typeof href === 'string') {
    const next = `${href}${href.includes('?') ? '&' : '?'}via=${via}`
    return isSafeInternalPath(next, true) ? next : href
  }
  if (!href.params) {
    return href
  }
  const params = href.params
  const id = 'id' in params && (typeof params.id === 'string' || typeof params.id === 'number') ? params.id : undefined
  if (id === undefined) {
    return href
  }
  switch (href.pathname) {
    case '/cars/[id]':
      return { pathname: '/cars/[id]', params: { ...params, id, via } }
    case '/buses/[id]':
      return { pathname: '/buses/[id]', params: { ...params, id, via } }
    case '/equipment/[id]':
      return { pathname: '/equipment/[id]', params: { ...params, id, via } }
    case '/equipment/operators/[id]':
      return { pathname: '/equipment/operators/[id]', params: { ...params, id, via } }
    case '/parts/[id]':
      return { pathname: '/parts/[id]', params: { ...params, id, via } }
    case '/services/[id]':
      return { pathname: '/services/[id]', params: { ...params, id, via } }
    default:
      return href
  }
}

/** The home source a listing route was opened from, or null when it was opened elsewhere. */
export function homeFeedVia(params: unknown): HomeFeedVia | null {
  const p = params as RouteParams
  if (!p || typeof p !== 'object') return null
  if (HOME_VIAS.includes(p.via)) return p.via as HomeFeedVia
  const nested = p.params as RouteParams
  if (nested && typeof nested === 'object' && HOME_VIAS.includes(nested.via)) return nested.via as HomeFeedVia
  return null
}

/** True when the route (or the first screen of a nested stack it opens) came from the home feed. */
export function isOpenedFromHomeFeed(params: unknown): boolean {
  return homeFeedVia(params) !== null
}

export interface ListingSheetOptions {
  animation?: 'slide_from_bottom'
  gestureDirection?: 'vertical'
}

/** Screen options for the root stack: the sheet transition for home-feed pushes, nothing otherwise. */
export function listingSheetScreenOptions(params: unknown): ListingSheetOptions {
  if (!isOpenedFromHomeFeed(params)) return {}
  return { animation: 'slide_from_bottom', gestureDirection: 'vertical' }
}
