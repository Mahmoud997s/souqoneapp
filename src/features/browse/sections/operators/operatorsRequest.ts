import { equipmentApi } from '../../../../api/equipment'
import contract from '../../../../constants/options/options-contract.json'
import type { OperatorsQueryContract } from '../../../../types/contracts/operatorsQuery'
import { toSingleString } from '../../../../utils/browse-filters/routeParams'
import { mapOperatorToCard } from '../../../../utils/mappers'
import { operatorQueryKeys } from '../../../../utils/query-keys/operatorQueryKeys'
import { readListPage, type ListRequest } from '../../api/listRequest'
import type { BrowseState } from '../../model/filters'
import type { RouteParams } from '../../model/section'
import { limitsOf } from '../shared/queryParts'
import { readPlace } from '../shared/readPlace'
import { EXPERIENCE } from './operatorsOptions'

type Order = Pick<OperatorsQueryContract, 'sortBy' | 'sortOrder'>
/** Each order the page offers, but the first one: that is the server's own. Who takes work now is first in all of them. */
export const OPERATOR_ORDERS: Record<'experience' | 'cheapest' | 'dearest', Order> = {
  experience: { sortBy: 'experienceYears', sortOrder: 'desc' },
  cheapest: { sortBy: 'dailyRate', sortOrder: 'asc' },
  dearest: { sortBy: 'dailyRate', sortOrder: 'desc' },
}

const isOrder = (sort: string | null): sort is keyof typeof OPERATOR_ORDERS => sort !== null && sort in OPERATOR_ORDERS

/** What the server is asked for. A filter that is off is left out of the question. */
export function toOperatorsQuery({ text, filters, sort }: BrowseState): OperatorsQueryContract {
  const rate = limitsOf(filters.rate)
  const years = EXPERIENCE.find(({ value }) => value === filters.experience)
  return {
    search: text || undefined,
    operatorType: filters.role,
    equipmentType: filters.equipmentType,
    availableNow: filters.availableNow,
    isPriceNegotiable: filters.negotiable,
    governorateId: filters.governorate?.id,
    wilayaId: filters.wilaya?.id,
    minExperienceYears: years?.min,
    maxExperienceYears: years?.max,
    minDailyRate: rate.min,
    maxDailyRate: rate.max,
    ...(isOrder(sort) ? OPERATOR_ORDERS[sort] : {}),
  }
}

export function operatorsRequest(state: BrowseState): ListRequest {
  const query = toOperatorsQuery(state)
  return {
    key: operatorQueryKeys.operatorsInfinite(query),
    read: ({ page, limit, signal }) =>
      readListPage((config) => equipmentApi.getOperators({ ...query, page, limit }, config), mapOperatorToCard, signal),
  }
}

export function readOperatorsRoute(params: RouteParams): BrowseState {
  const role = toSingleString(params.operatorType)?.toUpperCase()
  return {
    text: '',
    filters: {
      role: contract.operatorType.find((known) => known === role),
      availableNow: toSingleString(params.availableNow) === 'true' || undefined,
      ...readPlace(params),
    },
    sort: null,
  }
}
