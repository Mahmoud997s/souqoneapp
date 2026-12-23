import { LISTING_STATUS_LABELS } from '../../../constants/listingStatus'

/** The statuses that end a listing. A saved listing can reach one after it was saved. */
const ENDED_STATUSES = ['SOLD', 'RENTED', 'ARCHIVED', 'SUSPENDED'] as const

/** Why the listing is over, in the words the card shows, or null while it is not. */
export function endedStatusLabel(status: string | undefined): string | null {
  const ended = ENDED_STATUSES.find((known) => known === status)
  return ended ? LISTING_STATUS_LABELS[ended] : null
}
