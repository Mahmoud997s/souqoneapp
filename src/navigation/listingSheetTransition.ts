import type { Href } from 'expo-router'

/**
 * Smart home plan 6.6: a listing opened from the home feed rises from the bottom
 * and closes the same way, with a swipe down to close on iOS. The home marks its
 * pushes with `via=home`; every other way into a listing keeps the usual slide.
 */
export const LISTING_SHEET_VIA = 'home'

type RouteParams = { via?: unknown; params?: unknown } | undefined | null

/** Marks a listing route pushed from the home feed. */
export function viaHomeFeed(href: Href): Href {
  if (typeof href !== 'string') return href
  const sep = href.includes('?') ? '&' : '?'
  return `${href}${sep}via=${LISTING_SHEET_VIA}` as Href
}

/** True when the route (or the first screen of a nested stack it opens) came from the home feed. */
export function isOpenedFromHomeFeed(params: unknown): boolean {
  const p = params as RouteParams
  if (!p || typeof p !== 'object') return false
  if (p.via === LISTING_SHEET_VIA) return true
  const nested = p.params as RouteParams
  return Boolean(nested && typeof nested === 'object' && nested.via === LISTING_SHEET_VIA)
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
