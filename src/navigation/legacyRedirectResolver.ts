import type { Href } from 'expo-router'
import { busesApi } from '../api/buses'
import { equipmentApi } from '../api/equipment'
import { listingsApi } from '../api/listings'
import { partsApi } from '../api/parts'
import { servicesApi } from '../api/services'
import { getDetailErrorKind } from '../utils/listing-detail/getDetailErrorKind'
import {
  editRoute,
  normalizeListingEntityType,
  type ListingRouteEntityType,
} from './listingRoutes'
import { unwrapApiData } from '../utils/unwrapApiData'

export type LegacyRedirectErrorKind = 'notFound' | 'offline' | 'timeout' | 'serverError' | 'error'

export type LegacyResolveResult =
  | { ok: true; entityType: ListingRouteEntityType; item: unknown }
  | { ok: false; errorKind: LegacyRedirectErrorKind }

export function mapErrorToRedirectKind(err: unknown): LegacyRedirectErrorKind {
  const kind = getDetailErrorKind(err)
  if (kind === 'notFound') return 'notFound'
  if (kind === 'offline') return 'offline'
  if (kind === 'timeout') return 'timeout'
  if (kind === 'serverError') return 'serverError'
  return 'error'
}

const PROBE_ORDER: ReadonlyArray<{
  entityType: ListingRouteEntityType
  fetchById: (id: string) => Promise<unknown>
}> = [
  { entityType: 'LISTING', fetchById: (id) => listingsApi.getById(id) },
  { entityType: 'BUS_LISTING', fetchById: (id) => busesApi.getById(id) },
  { entityType: 'EQUIPMENT_LISTING', fetchById: (id) => equipmentApi.getById(id) },
  { entityType: 'OPERATOR_LISTING', fetchById: (id) => equipmentApi.getOperatorById(id) },
  { entityType: 'SPARE_PART', fetchById: (id) => partsApi.getById(id) },
  { entityType: 'CAR_SERVICE', fetchById: (id) => servicesApi.getById(id) },
]

export async function resolveLegacyListingById(id: string): Promise<LegacyResolveResult> {
  for (const probe of PROBE_ORDER) {
    try {
      const res = await probe.fetchById(id)
      const item = unwrapApiData(res)
      if (item) {
        return { ok: true, entityType: probe.entityType, item }
      }
    } catch (err) {
      const errorKind = mapErrorToRedirectKind(err)
      if (errorKind !== 'notFound') {
        return { ok: false, errorKind }
      }
    }
  }
  return { ok: false, errorKind: 'notFound' }
}

const PARKED_EDIT_TYPES = new Set(['jobs', 'job', 'transport', 'heavy_transport'])

export async function resolveLegacyEditRoute(
  id: string,
  rawType?: string | null,
  isStale?: () => boolean
): Promise<{ ok: true; href: Href } | { ok: false; errorKind: LegacyRedirectErrorKind }> {
  if (rawType) {
    if (PARKED_EDIT_TYPES.has(rawType.trim().toLowerCase())) {
      return { ok: true, href: '/(tabs)' }
    }
    // Every edit page reads its own ad.
    return { ok: true, href: editRoute(normalizeListingEntityType(rawType), id) }
  }

  const resolved = await resolveLegacyListingById(id)
  if (!resolved.ok || isStale?.()) {
    return resolved.ok ? { ok: false, errorKind: 'error' } : resolved
  }

  return { ok: true, href: editRoute(resolved.entityType, id) }
}
