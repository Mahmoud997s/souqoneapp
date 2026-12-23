import { formatLocation } from './mappers'
import { type CardItemLike, getCardItemField } from './cardItemHelpers'

/** Between the governorate and the wilaya in the text `formatLocation` builds. */
const PLACE_SEPARATOR = '، '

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

/** Where a listing is, in a card too narrow for both: the wilaya, or the governorate when that is all it says. */
export function nearestPlaceName(place: string): string {
  return place.split(PLACE_SEPARATOR).pop() ?? place
}
