import { formatLocation } from './mappers'
import { type CardItemLike, getCardItemField } from './cardItemHelpers'

/**
 * The one location text a listing card shows.
 * A mapped card (it has `raw`) already carries its label in `governorate`, built by the mapper's
 * `formatLocation`. A row that no mapper ran on is formatted with that same `formatLocation`.
 * Unknown location strings come back as '' so the card hides the row instead of showing a raw code.
 */
export function getListingLocationText(item: CardItemLike | null | undefined): string {
  if (!item) return ''
  if (getCardItemField(item, 'raw') != null) {
    const governorate = getCardItemField(item, 'governorate')
    return typeof governorate === 'string' ? governorate : ''
  }
  return formatLocation(item)
}
