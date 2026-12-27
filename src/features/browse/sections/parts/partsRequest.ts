import { partsApi } from '../../../../api/parts'
import contract from '../../../../constants/options/options-contract.json'
import { isSectionDealType } from '../../../../constants/options/dealType'
import type { PartsQueryContract, PartsSortField, PartsSortOrder } from '../../../../types/contracts/partsQuery'
import { decodeSearchParam, toSingleString } from '../../../../utils/browse-filters/routeParams'
import { mapPartToCard } from '../../../../utils/mappers'
import { partQueryKeys } from '../../../../utils/query-keys/partQueryKeys'
import { readListPage, type ListRequest } from '../../api/listRequest'
import type { BrowseState, Range } from '../../model/filters'
import type { RouteParams } from '../../model/section'
import { limitsOf } from '../shared/queryParts'

interface PartSort {
  sortBy: PartsSortField
  sortOrder: PartsSortOrder
}

/** Each order the page offers, but the first one: that is the server's own. */
export const PART_SORTS = {
  priceLow: { sortBy: 'price', sortOrder: 'asc' },
  priceHigh: { sortBy: 'price', sortOrder: 'desc' },
} as const satisfies Record<string, PartSort>

const isPartSort = (sort: string | null): sort is keyof typeof PART_SORTS => sort !== null && sort in PART_SORTS

const YES = 'true'
const isYes = (value: string | undefined) => (value === undefined ? undefined : value === YES)

/** What the server is asked for. A filter that is off is left out of the question. */
export function toPartsQuery({ text, filters, sort }: BrowseState): PartsQueryContract {
  const price = limitsOf(filters.price)
  return {
    search: text || undefined,
    dealType: filters.deal,
    isOriginal: isYes(filters.original),
    partCategory: filters.partCategory,
    make: filters.brand,
    condition: filters.condition,
    hasWarranty: isYes(filters.warranty),
    compatibleVehicleType: filters.vehicleType,
    partNumber: filters.partNumber?.trim(),
    governorateId: filters.governorate?.id,
    wilayaId: filters.wilaya?.id,
    minPrice: price.min,
    maxPrice: price.max,
    ...(isPartSort(sort) ? PART_SORTS[sort] : {}),
  }
}

export function partsRequest(state: BrowseState): ListRequest {
  const query = toPartsQuery(state)
  return {
    key: partQueryKeys.partsInfinite(query),
    read: ({ page, limit, signal }) =>
      readListPage((config) => partsApi.getAll({ ...query, page, limit }, config), mapPartToCard, signal),
  }
}

function priceOf(params: RouteParams): Range | undefined {
  const [min, max] = [params.priceMin, params.priceMax].map((param) => {
    const price = Number(toSingleString(param) ?? NaN)
    return price >= 0 ? price : null
  })
  return min === null && max === null ? undefined : [min, max]
}

export function readPartsRoute(params: RouteParams): BrowseState {
  const named = (param: RouteParams[string]) => toSingleString(param)?.toUpperCase()
  const deal = named(params.dealType)
  const category = named(params.category)
  const condition = named(params.condition)
  const original = toSingleString(params.isOriginal)
  return {
    text: decodeSearchParam(params.q),
    filters: {
      deal: isSectionDealType('parts', deal) ? deal : undefined,
      original: ['true', 'false'].find((known) => known === original),
      partCategory: contract.partCategory.find((known) => known === category),
      brand: toSingleString(params.make),
      condition: contract.partCondition.find((known) => known === condition),
      partNumber: toSingleString(params.partNumber),
      price: priceOf(params),
    },
    sort: null,
  }
}
