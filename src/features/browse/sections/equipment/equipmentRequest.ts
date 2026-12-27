import { equipmentApi } from '../../../../api/equipment'
import contract from '../../../../constants/options/options-contract.json'
import { isSectionDealType } from '../../../../constants/options/dealType'
import type { EquipmentQueryContract, EquipmentSort } from '../../../../types/contracts/equipmentQuery'
import { decodeSearchParam, toSingleString } from '../../../../utils/browse-filters/routeParams'
import { mapEquipmentToCard } from '../../../../utils/mappers'
import { equipmentQueryKeys } from '../../../../utils/query-keys/equipmentQueryKeys'
import { readListPage, type ListRequest } from '../../api/listRequest'
import type { BrowseState } from '../../model/filters'
import type { RouteParams } from '../../model/section'
import { limitsOf } from '../shared/queryParts'

/** Each order the page offers, but the first one: that is the server's own. */
export const EQUIPMENT_SORTS = ['price_asc', 'price_desc', 'year_desc', 'views_desc'] as const satisfies readonly EquipmentSort[]

/** What the server is asked for. A filter that is off is left out of the question. */
export function toEquipmentQuery({ text, filters, sort }: BrowseState): EquipmentQueryContract {
  const price = limitsOf(filters.price)
  const year = limitsOf(filters.year)
  return {
    search: text || undefined,
    dealType: filters.deal,
    equipmentType: filters.equipmentType,
    make: filters.brand,
    condition: filters.condition,
    governorateId: filters.governorate?.id,
    wilayaId: filters.wilaya?.id,
    minPrice: price.min,
    maxPrice: price.max,
    yearMin: year.min,
    yearMax: year.max,
    // "Fewer than 1,000 hours" leaves 1,000 itself out.
    hoursUsedMax: filters.hours ? Number(filters.hours) - 1 : undefined,
    sortBy: EQUIPMENT_SORTS.find((offered) => offered === sort),
  }
}

export function equipmentRequest(state: BrowseState): ListRequest {
  const query = toEquipmentQuery(state)
  return {
    key: equipmentQueryKeys.equipmentInfinite(query),
    read: ({ page, limit, signal }) =>
      readListPage((config) => equipmentApi.getAll({ ...query, page, limit }, config), mapEquipmentToCard, signal),
  }
}

/** A link names the condition as `type=used`. */
export function readEquipmentRoute(params: RouteParams): BrowseState {
  const named = (param: RouteParams[string]) => toSingleString(param)?.toUpperCase()
  const deal = named(params.dealType)
  const type = named(params.equipmentType)
  const condition = named(params.type)
  return {
    text: decodeSearchParam(params.search),
    filters: {
      deal: isSectionDealType('equipment', deal) ? deal : undefined,
      equipmentType: contract.equipmentType.find((known) => known === type),
      condition: contract.itemCondition.find((known) => known === condition),
    },
    sort: null,
  }
}
