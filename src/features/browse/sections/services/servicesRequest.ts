import { servicesApi } from '../../../../api/services'
import contract from '../../../../constants/options/options-contract.json'
import type { ServicesQuery } from '../../../../types/contracts/servicesQuery'
import { decodeSearchParam, toSingleString } from '../../../../utils/browse-filters/routeParams'
import { mapServiceToCard } from '../../../../utils/mappers'
import { serviceQueryKeys } from '../../../../utils/query-keys/serviceQueryKeys'
import { readListPage, type ListRequest } from '../../api/listRequest'
import { NEAR_KM, type BrowseState } from '../../model/filters'
import type { RouteParams } from '../../model/section'
import { readPlace } from '../shared/readPlace'

/** What the server is asked for. A filter that is off is left out of the question. */
export function toServicesQuery({ text, filters }: BrowseState): ServicesQuery {
  const { nearMe } = filters
  return {
    search: text || undefined,
    providerType: filters.provider,
    serviceType: filters.serviceType,
    specializations: filters.specialties && [...filters.specialties],
    isOpenNow: filters.openNow,
    isHomeService: filters.comesToYou,
    governorateId: filters.governorate?.id,
    wilayaId: filters.wilaya?.id,
    ...(nearMe ? { latitude: nearMe.lat, longitude: nearMe.lng, radiusKm: NEAR_KM } : {}),
  }
}

export function servicesRequest(state: BrowseState): ListRequest {
  const query = toServicesQuery(state)
  return {
    key: serviceQueryKeys.servicesInfinite(query),
    read: ({ page, limit, signal }) =>
      readListPage((config) => servicesApi.getAll({ ...query, page, limit }, config), mapServiceToCard, signal),
  }
}

export function readServicesRoute(params: RouteParams): BrowseState {
  const named = (param: RouteParams[string]) => toSingleString(param)?.toUpperCase()
  const type = named(params.serviceType)
  const provider = named(params.providerType)
  return {
    text: decodeSearchParam(params.q),
    filters: {
      provider: contract.providerType.find((known) => known === provider),
      serviceType: contract.serviceType.find((known) => known === type),
      comesToYou: toSingleString(params.isHomeService) === 'true' || undefined,
      ...readPlace(params),
    },
    sort: null,
  }
}
