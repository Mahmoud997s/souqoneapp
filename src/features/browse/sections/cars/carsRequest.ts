import { listingsApi } from '../../../../api/listings'
import { buildConditionParams, USED_CONDITIONS } from '../../../../constants/options/conditions'
import { isSectionDealType } from '../../../../constants/options/dealType'
import type { CarSortField, CarSortOrder, CarsQuery } from '../../../../types/contracts/carsQuery'
import { decodeSearchParam, toSingleString } from '../../../../utils/browse-filters/routeParams'
import { mapListingToCard } from '../../../../utils/mappers'
import { listingKeys } from '../../../../utils/query-keys/carQueryKeys'
import { readListPage, type ListRequest } from '../../api/listRequest'
import { OFFERED_CONDITIONS } from './carsOptions'
import type { BrowseState, Filters, Range } from '../../model/filters'
import type { RouteParams } from '../../model/section'

interface CarSort {
  sortBy: CarSortField
  sortOrder: CarSortOrder
}

/** Each order the page offers, but the first one: that is the server's own. */
export const CAR_SORTS = {
  priceLow: { sortBy: 'price', sortOrder: 'asc' },
  priceHigh: { sortBy: 'price', sortOrder: 'desc' },
  yearNew: { sortBy: 'year', sortOrder: 'desc' },
  mileageLow: { sortBy: 'mileage', sortOrder: 'asc' },
  mostSeen: { sortBy: 'viewCount', sortOrder: 'desc' },
} as const satisfies Record<string, CarSort>

const isCarSort = (sort: string | null): sort is keyof typeof CAR_SORTS => sort !== null && sort in CAR_SORTS

const limitsOf = (range: Range | undefined) => ({ min: range?.[0] ?? undefined, max: range?.[1] ?? undefined })

/** What the server is asked for. A filter that is off is left out of the question. */
export function toCarsQuery({ text, filters, sort }: BrowseState): CarsQuery {
  const price = limitsOf(filters.price)
  const year = limitsOf(filters.year)
  const mileage = limitsOf(filters.mileage)
  return {
    search: text || undefined,
    dealType: filters.deal,
    make: filters.brand,
    model: filters.model,
    trim: filters.trim,
    bodyType: filters.bodyType,
    ...buildConditionParams(filters.condition),
    transmission: filters.transmission,
    fuelType: filters.fuel,
    driveType: filters.drive,
    governorateId: filters.governorate?.id,
    wilayaId: filters.wilaya?.id,
    priceMin: price.min,
    priceMax: price.max,
    yearMin: year.min,
    yearMax: year.max,
    mileageMin: mileage.min,
    mileageMax: mileage.max,
    ...(isCarSort(sort) ? CAR_SORTS[sort] : {}),
  }
}

export function carsRequest(state: BrowseState): ListRequest {
  const query = toCarsQuery(state)
  return {
    key: listingKeys.carsInfinite(query),
    read: ({ page, limit, signal }) =>
      readListPage((config) => listingsApi.getAll({ ...query, page, limit }, config), mapListingToCard, signal),
  }
}

/** The page offers three conditions, and "used" stands for every other the server knows. */
function conditionOf(param: string | undefined): string | undefined {
  const condition = param?.toUpperCase()
  if (condition === undefined) return undefined
  if (OFFERED_CONDITIONS.some((offered) => offered === condition)) return condition
  return USED_CONDITIONS.includes(condition) ? 'USED' : undefined
}

/** A link names the condition as `condition=USED`, and an older one as `type=used`. */
export function readCarsRoute(params: RouteParams): BrowseState {
  const deal = toSingleString(params.dealType)?.toUpperCase()
  const filters: Filters = {
    deal: isSectionDealType('cars', deal) ? deal : undefined,
    brand: toSingleString(params.make),
    condition: conditionOf(toSingleString(params.condition)) ?? conditionOf(toSingleString(params.type)),
  }
  return { text: decodeSearchParam(params.search), filters, sort: null }
}
