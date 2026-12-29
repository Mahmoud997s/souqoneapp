import { MAX_POSITION, type SimilarRowPlace } from '../features/home/events/feedEventTypes'

/** A page opened from the similar row under another ad says so, for its events. The transition is the usual one. */
const VIA = 'similar'
/** The server's rule for a serving's id: a link typed by hand must not get a whole batch refused. */
const SERVING_ID = /^[A-Za-z0-9_-]{8,64}$/

export function similarRowParams({ servingId, position }: SimilarRowPlace): Record<string, string> {
  return { via: VIA, servingId, position: String(position) }
}

/** The place in a similar row a page was opened from, or null when it was opened elsewhere. */
export function similarRowPlace(params: { via?: unknown; servingId?: unknown; position?: unknown }): SimilarRowPlace | null {
  const { via, servingId, position } = params
  if (via !== VIA || typeof servingId !== 'string' || !SERVING_ID.test(servingId)) return null
  const place = typeof position === 'string' && /^\d+$/.test(position) ? Number(position) : NaN
  return place <= MAX_POSITION ? { servingId, position: place } : null
}
