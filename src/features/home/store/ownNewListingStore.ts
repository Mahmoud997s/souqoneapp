import { create } from 'zustand'
import type {
  HomeFeedCard,
  HomeFeedCardItem,
  HomeFeedEntityType,
  HomeFeedSection,
} from '../api/homeFeedTypes'

/**
 * G3 (plan): the listing the user just published shows on top of their own home,
 * in the same session, with the line "إعلانك اتنشر". Nobody else sees it there
 * (they get it from the new-ads pill). It lives in memory only: a new app start,
 * another account or the end of the feed session (30 minutes, the server's
 * session life) lets it go.
 *
 * The card is the create call's own answer: the same row the section's list
 * sends (contract R3), so the section's mapper draws it, and no extra request
 * is made (opening the listing would count a view).
 */
export const OWN_NEW_LISTING_TTL_MS = 30 * 60 * 1000

export const HOME_ENTITY_SECTION: Record<HomeFeedEntityType, Exclude<HomeFeedSection, 'all'>> = {
  CAR: 'cars',
  BUS: 'buses',
  EQUIPMENT: 'equipment',
  PART: 'parts',
  SERVICE: 'services',
  OPERATOR: 'operators',
}

export interface OwnNewListing {
  entityType: HomeFeedEntityType
  id: string
  card: HomeFeedCard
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

/** The photos in the order the seller put them (the create answer does not sort them). */
function orderedImages(images: unknown): unknown {
  if (!Array.isArray(images)) return images
  const withOrder = images.every((img) => img && typeof img === 'object' && typeof (img as { order?: unknown }).order === 'number')
  if (!withOrder) return images
  return [...images].sort((a, b) => (a as { order: number }).order - (b as { order: number }).order)
}

/**
 * Called by each create screen once the listing is published (never on edit).
 * Screens that attach the photos after the create call pass the photos that were
 * saved, so the card shows what the listing has. Does nothing without a signed-in
 * owner or a listing id.
 */
export function rememberOwnNewListing(
  entityType: HomeFeedEntityType,
  response: unknown,
  ownerId: string | null | undefined,
  options?: { images?: readonly string[] },
): void {
  const created = createdListingFrom(response)
  if (!created || !ownerId) return
  const card: HomeFeedCard = options?.images
    ? { ...created, images: [...options.images], _count: { images: options.images.length } }
    : Array.isArray(created.images)
      ? { ...created, images: orderedImages(created.images) }
      : created
  useOwnNewListingStore.getState().remember({
    entityType,
    id: String((created as { id: string }).id),
    card,
    ownerId,
    expiresAt: Date.now() + OWN_NEW_LISTING_TTL_MS,
  })
}

/** The own listing as a feed item for this viewer and tab, or null. */
export function ownNewListingItem(
  listing: OwnNewListing | null,
  viewerId: string | null,
  section: HomeFeedSection,
): HomeFeedCardItem | null {
  if (!listing || !viewerId || listing.ownerId !== viewerId) return null
  if (section !== 'all' && HOME_ENTITY_SECTION[listing.entityType] !== section) return null
  return {
    key: `${listing.entityType}:${listing.id}`,
    kind: 'card',
    layout: 'large',
    entityType: listing.entityType,
    id: listing.id,
    card: listing.card,
  }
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
