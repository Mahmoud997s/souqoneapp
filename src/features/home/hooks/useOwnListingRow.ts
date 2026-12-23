import { useMemo } from 'react'
import { useAuthStore } from '../../../store/authStore'
import { useOwnNewListingStore } from '../store/ownNewListingStore'
import type { HomeRow } from '../utils/buildHomeRows'

/** The row of the listing the user has just published. None for anyone else, or once it was removed. */
export function useOwnListingRow(removedKeys: ReadonlySet<string>): HomeRow | null {
  const userId = useAuthStore((s) => s.user?.id)
  const listing = useOwnNewListingStore((s) => s.listing)
  const isShown = listing !== null && listing.ownerId === userId && !removedKeys.has(listing.key)
  return useMemo(() => (isShown && listing ? { type: 'own', key: 'own', listing } : null), [isShown, listing])
}
