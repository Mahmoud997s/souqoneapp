import { create } from 'zustand'
import type { HomeFeedCard, HomeFeedEntityType, HomeFeedListing } from '../api/homeFeedTypes'

/**
 * The listing the user just published stands on top of their own home for a while
 * ("إعلانك اتنشر"). Nobody else sees it there. It lives in memory only: a new app
 * start, another account or the end of the feed session (30 minutes, the server's
 * session life) lets it go.
 *
 * It keeps the create call's own answer, so no extra request is made
 * (opening the listing would count a view).
 */
export const OWN_NEW_LISTING_TTL_MS = 30 * 60 * 1000

export interface OwnNewListing extends HomeFeedListing {
  ownerId: string
  expiresAt: number
}

interface OwnNewListingState {
  listing: OwnNewListing | null
  remember: (listing: OwnNewListing) => void
  forget: () => void
}

let expiryTimer: ReturnType<typeof setTimeout> | null = null

function clearExpiry() {
  if (expiryTimer) clearTimeout(expiryTimer)
  expiryTimer = null
}

export const useOwnNewListingStore = create<OwnNewListingState>((set, get) => ({
  listing: null,
  remember: (listing) => {
    clearExpiry()
    set({ listing })
    expiryTimer = setTimeout(() => {
      expiryTimer = null
      if (get().listing === listing) set({ listing: null })
    }, Math.max(0, listing.expiresAt - Date.now()))
  },
  forget: () => {
    clearExpiry()
    set({ listing: null })
  },
}))

/**
 * The created listing in a create call's answer: the axios response's body, or
 * the body's `data` when the server wraps it. Null when it has no id.
 */
export function createdListingFrom(response: unknown): HomeFeedCard | null {
  const candidates = [
    (response as { data?: { data?: unknown } } | null)?.data?.data,
    (response as { data?: unknown } | null)?.data,
    response,
  ]
  for (const c of candidates) {
    if (c && typeof c === 'object' && !Array.isArray(c)) {
      const id = (c as { id?: unknown }).id
      if (typeof id === 'string' && id.length > 0) return c as HomeFeedCard
    }
  }
  return null
}

/**
 * Called by each create screen once the listing is published (never on edit).
 * Does nothing without a signed-in owner or a listing id.
 */
export function rememberOwnNewListing(
  entityType: HomeFeedEntityType,
  response: unknown,
  ownerId: string | null | undefined,
): void {
  const created = createdListingFrom(response)
  if (!created || !ownerId) return
  useOwnNewListingStore.getState().remember({
    key: `${entityType}:${created.id}`,
    entityType,
    id: String(created.id),
    card: created,
    ownerId,
    expiresAt: Date.now() + OWN_NEW_LISTING_TTL_MS,
  })
}

/**
 * Called when the user edits a listing: if it is the one on top of their home,
 * it leaves the top, so the home never shows the copy from before the edit.
 * The feed shows the listing as the server has it now.
 */
export function forgetOwnNewListing(id: string | null | undefined): void {
  if (!id) return
  const { listing, forget } = useOwnNewListingStore.getState()
  if (listing && listing.id === String(id)) forget()
}
