import { toSingleString } from '../../../../utils/browse-filters/routeParams'
import { BROWSE_TEXTS } from '../../browseTexts'
import type { Filters, PlaceRef } from '../../model/filters'
import type { RouteParams } from '../../model/section'

/** A place that a link names by the server's number. A link that leaves out its name still filters by it. */
function placeOf(id: RouteParams[string], name: RouteParams[string]): PlaceRef | undefined {
  const number = Number(toSingleString(id))
  return Number.isInteger(number) && number > 0 ? { id: number, name: toSingleString(name) ?? BROWSE_TEXTS.place } : undefined
}

/** The governorate and the wilaya of a link. */
export function readPlace(params: RouteParams): Pick<Filters, 'governorate' | 'wilaya'> {
  const governorate = placeOf(params.governorateId, params.governorate)
  return { governorate, wilaya: governorate && placeOf(params.wilayaId, params.wilaya) }
}
