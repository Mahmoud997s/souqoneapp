/** The statuses that end a listing, in the words the card shows. A saved listing can reach one after it was saved. */
const ENDED_LABELS = new Map([
  ['SOLD', 'مباع'],
  ['RENTED', 'مؤجر'],
  ['ARCHIVED', 'مؤرشف'],
  ['SUSPENDED', 'موقوف'],
])

/** Why the listing is over, or null while it is not. */
export function endedStatusLabel(status: string | undefined): string | null {
  return (status && ENDED_LABELS.get(status)) || null
}
