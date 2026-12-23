import { fieldsOf, flagField } from './fields'

/** The id itself, or the id of the person it is written on. */
function idOf(value: unknown): string | null {
  const id = typeof value === 'string' ? value : fieldsOf(value).id
  return typeof id === 'string' ? id.trim() || null : null
}

/** Who published the listing. Each section's row names them its own way. */
export function extractListingOwnerId(listing: unknown): string | null {
  const { userId, sellerId, ownerId, authorId, user, seller } = fieldsOf(listing)
  return [userId, sellerId, ownerId, authorId, user, seller].map(idOf).find((id) => id !== null) ?? null
}

/** Whether the viewer published it. The server's own answer wins: search hits carry one, and no owner. */
export function isOwnListing(listing: unknown, viewerId?: string | null): boolean {
  const viewer = viewerId?.trim()
  if (!viewer) return false
  return flagField(fieldsOf(listing).isOwn) ?? extractListingOwnerId(listing) === viewer
}
