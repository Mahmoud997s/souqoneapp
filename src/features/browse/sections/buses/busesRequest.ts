import { busesApi } from '../../../../api/buses'
import { isSectionDealType } from '../../../../constants/options/dealType'
import type { BusesQueryContract, BusSort } from '../../../../types/contracts/busesQuery'
import { decodeSearchParam, toSingleString } from '../../../../utils/browse-filters/routeParams'
import { mapBusToCard } from '../../../../utils/mappers'
import { busQueryKeys } from '../../../../utils/query-keys/busQueryKeys'
import { readListPage, type ListRequest } from '../../api/listRequest'
import type { BrowseState } from '../../model/filters'
import type { RouteParams } from '../../model/section'
import { limitsOf } from '../shared/queryParts'
import { OFFERED_CONDITIONS } from './busesOptions'

/** A bus is sold alone, or with the contract it works on. To the server both are a sale. */
export const WITH_CONTRACT = 'SALE_WITH_CONTRACT'
const dealOf = (deal: string | undefined) => {
  if (deal === WITH_CONTRACT) return { dealType: 'SALE', hasContract: true }
  return deal === 'SALE' ? { dealType: deal, hasContract: false } : { dealType: deal }
}

/** Each order the page offers, but the first one: that is the server's own. */
export const BUS_SORTS = ['popular', 'price_asc', 'price_desc'] as const satisfies readonly BusSort[]

/** What the server is asked for. A filter that is off is left out of the question. */
export function toBusesQuery({ text, filters, sort }: BrowseState): BusesQueryContract {
  const price = limitsOf(filters.price)
  const year = limitsOf(filters.year)
  return {
    search: text || undefined,
    ...dealOf(filters.deal),
    make: filters.brand,
    busType: filters.busType,
    condition: filters.condition,
    transmission: filters.transmission,
    fuelType: filters.fuel,
    governorateId: filters.governorate?.id,
    wilayaId: filters.wilaya?.id,
    minPrice: price.min,
    maxPrice: price.max,
    yearMin: year.min,
    yearMax: year.max,
    minCapacity: filters.capacity ? Number(filters.capacity) : undefined,
    isPremium: filters.premium,
    sort: BUS_SORTS.find((offered) => offered === sort),
  }
}

export function busesRequest(state: BrowseState): ListRequest {
  const query = toBusesQuery(state)
  return {
    key: busQueryKeys.busesInfinite(query),
    read: ({ page, limit, signal }) =>
      readListPage((config) => busesApi.getAll({ ...query, page, limit }, config), mapBusToCard, signal),
  }
}

/** A link asks for the buses with a contract by `hasContract`, and for the premium ones by either of two names. */
export function readBusesRoute(params: RouteParams): BrowseState {
  const isOn = (param: RouteParams[string]) => toSingleString(param) === 'true'
  const deal = toSingleString(params.dealType)?.toUpperCase()
  const condition = toSingleString(params.condition)?.toUpperCase()
  return {
    text: decodeSearchParam(params.search),
    filters: {
      deal: isSectionDealType('buses', deal) ? (deal === 'SALE' && isOn(params.hasContract) ? WITH_CONTRACT : deal) : undefined,
      condition: OFFERED_CONDITIONS.find((offered) => offered === condition),
      premium: isOn(params.isPremium) || isOn(params.featured) || undefined,
    },
    sort: null,
  }
}
