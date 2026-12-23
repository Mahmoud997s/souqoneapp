/** Between the governorate and the wilaya in the text `formatLocation` builds. */
const PLACE_SEPARATOR = '، '

/** Where a listing is, in a card too narrow for both: the wilaya, or the governorate when that is all it says. */
export function nearestPlaceName(place: string): string {
  return place.split(PLACE_SEPARATOR).pop() ?? place
}
