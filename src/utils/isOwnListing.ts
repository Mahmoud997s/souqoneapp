/**
 * Helper to determine whether a listing belongs to the currently authenticated user.
 * Supports all vertical item shapes (cars, buses, equipment, parts, services, and unified cards).
 */

function extractId(val: unknown): string | null {
  if (typeof val === 'string' && val.trim().length > 0) {
    return val.trim()
  }
  if (val && typeof val === 'object' && 'id' in val) {
    const idVal = (val as { id: unknown }).id
    if (typeof idVal === 'string' && idVal.trim().length > 0) {
      return idVal.trim()
    }
  }
  return null
}

/**
 * Extracts the owner (seller/user) ID from a listing across all vertical item shapes.
 * Handles both flattened items and wrapped items containing a `.raw` payload.
 */
export function extractListingOwnerId(item: unknown): string | null {
  if (!item || typeof item !== 'object') {
    return null
  }

  const it = item as Record<string, unknown>
  const raw = it.raw && typeof it.raw === 'object' ? (it.raw as Record<string, unknown>) : null

  const candidates: unknown[] = [
    it.userId,
    it.sellerId,
    it.ownerId,
    it.authorId,
    it.user,
    it.seller,
    raw?.userId,
    raw?.sellerId,
    raw?.ownerId,
    raw?.authorId,
    raw?.user,
    raw?.seller,
  ]

  for (const candidate of candidates) {
    const extracted = extractId(candidate)
    if (extracted) {
      return extracted
    }
  }

  return null
}

/**
 * The backend's own answer, when it sent one. Search hits carry no owner id (the backend
 * strips it) and a boolean `isOwn` for the logged-in viewer instead.
 */
function backendIsOwn(item: unknown): boolean | null {
  if (!item || typeof item !== 'object') return null
  const it = item as Record<string, unknown>
  if (typeof it.isOwn === 'boolean') return it.isOwn
  const raw = it.raw && typeof it.raw === 'object' ? (it.raw as Record<string, unknown>) : null
  if (raw && typeof raw.isOwn === 'boolean') return raw.isOwn
  return null
}

/**
 * Returns true if the listing belongs to the currently authenticated user.
 * Returns false if currentUserId is missing/empty or if the item is invalid.
 * A boolean `isOwn` from the backend decides first; otherwise the owner id is compared,
 * and false is returned when it cannot be extracted.
 */
export function isOwnListing(item: unknown, currentUserId?: string | null): boolean {
  if (!currentUserId || typeof currentUserId !== 'string' || currentUserId.trim().length === 0) {
    return false
  }

  const fromBackend = backendIsOwn(item)
  if (fromBackend !== null) {
    return fromBackend
  }

  const ownerId = extractListingOwnerId(item)
  if (!ownerId) {
    return false
  }

  return ownerId === currentUserId.trim()
}
