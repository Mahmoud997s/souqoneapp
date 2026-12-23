import type { QueryClient } from '@tanstack/react-query'
import type { OwnerAction, OwnerActionId } from '../../types/ownerActions.types'
import { listingsApi } from '../../api/listings'
import { busesApi } from '../../api/buses'
import { equipmentApi } from '../../api/equipment'
import { partsApi } from '../../api/parts'
import { servicesApi } from '../../api/services'
import { useHomeRemovedStore } from '../../store/homeRemovedStore'
import { isSectionDealType } from '../../constants/options/dealType'
import {
  buildBusOwnerActions,
  buildCarOwnerActions,
  buildEquipmentOwnerActions,
  buildPartOwnerActions,
  buildServiceOwnerActions,
  CAR_STATUS_ACTION,
  OWNER_STATUS_TARGET,
  type ListingStatus,
} from '../listing-detail/ownerActionMatrix'
import { invalidateCarListingQueries } from '../listing-detail/queryKeys'
import { busQueryKeys, invalidateBusListingQueries } from '../listing-detail/busQueryKeys'
import { equipmentQueryKeys, invalidateEquipmentListingQueries } from '../listing-detail/equipmentQueryKeys'
import { invalidatePartListingQueries, partQueryKeys } from '../listing-detail/partQueryKeys'
import { invalidateServiceListingQueries, serviceQueryKeys } from '../listing-detail/serviceQueryKeys'

/** The sections whose owner can change a listing's status. Operators use the availability switch. */
export type OwnerStatusSection = 'car' | 'bus' | 'equipment' | 'part' | 'service'

export function isOwnerStatusSection(entityType: string): entityType is OwnerStatusSection {
  return (
    entityType === 'car' ||
    entityType === 'bus' ||
    entityType === 'equipment' ||
    entityType === 'part' ||
    entityType === 'service'
  )
}

/** The owner actions for a listing, from the one matrix that mirrors the server's status rules. */
export function buildSectionOwnerActions(
  section: OwnerStatusSection,
  status: ListingStatus,
  dealType: unknown,
): OwnerAction[] {
  switch (section) {
    case 'car':
      return isSectionDealType('cars', dealType) ? buildCarOwnerActions(status, dealType) : []
    case 'bus':
      return isSectionDealType('buses', dealType) ? buildBusOwnerActions(status, dealType) : []
    case 'equipment':
      return buildEquipmentOwnerActions(status, isSectionDealType('equipment', dealType) ? dealType : undefined)
    case 'part':
      return buildPartOwnerActions(status, isSectionDealType('parts', dealType) ? dealType : undefined)
    case 'service':
      return buildServiceOwnerActions(status)
  }
}

type StatusRequest = (id: string, version: number) => Promise<unknown>

const PART_STATUS_REQUESTS: Partial<Record<OwnerActionId, StatusRequest>> = {
  markSold: (id, version) => partsApi.markSold(id, version),
  archive: (id, version) => partsApi.archive(id, version),
  stopSearch: (id, version) => partsApi.archive(id, version),
  restore: (id, version) => partsApi.restore(id, version),
}

const SERVICE_STATUS_REQUESTS: Partial<Record<OwnerActionId, StatusRequest>> = {
  archive: (id, version) => servicesApi.archive(id, version),
  restore: (id, version) => servicesApi.restore(id, version),
}

function statusRequestFor(section: OwnerStatusSection, actionId: OwnerActionId): StatusRequest | undefined {
  switch (section) {
    case 'car': {
      const carAction = CAR_STATUS_ACTION[actionId]
      return carAction ? (id, version) => listingsApi.updateStatus(id, carAction, version) : undefined
    }
    case 'bus': {
      const status = OWNER_STATUS_TARGET[actionId]
      return status ? (id, version) => busesApi.update(id, { version, status }) : undefined
    }
    case 'equipment': {
      const status = OWNER_STATUS_TARGET[actionId]
      return status ? (id, version) => equipmentApi.update(id, { version, status }) : undefined
    }
    case 'part':
      return PART_STATUS_REQUESTS[actionId]
    case 'service':
      return SERVICE_STATUS_REQUESTS[actionId]
  }
}

/** Refreshes the section's detail, lists, my listings and search caches for one listing. */
function invalidateSectionListing(
  queryClient: QueryClient,
  section: OwnerStatusSection,
  id: string,
  options?: { removeDetail: true },
): Promise<void> {
  switch (section) {
    case 'car':
      return invalidateCarListingQueries(queryClient, id, options)
    case 'bus':
      return invalidateBusListingQueries(queryClient, id, options)
    case 'equipment':
      return invalidateEquipmentListingQueries(queryClient, id, options)
    case 'part':
      return invalidatePartListingQueries(queryClient, id, options)
    case 'service':
      return invalidateServiceListingQueries(queryClient, id, options)
  }
}

const HOME_CARD_TYPE: Record<OwnerStatusSection, string> = {
  car: 'CAR',
  bus: 'BUS',
  equipment: 'EQUIPMENT',
  part: 'PART',
  service: 'SERVICE',
}

/** An open home follows the owner's change at once. Like the server, it shows active listings only. */
export function showInHome(section: OwnerStatusSection, id: string, isActive: boolean): void {
  const { markRemoved, markReturned } = useHomeRemovedStore.getState()
  const mark = isActive ? markReturned : markRemoved
  mark(`${HOME_CARD_TYPE[section]}:${id}`)
}

export interface OwnerStatusCommand {
  section: OwnerStatusSection
  id: string
  version: number
  actionId: OwnerActionId
}

/**
 * Sends one owner status change to the section's endpoint with the listing's version, then
 * refreshes that section's detail, lists, my listings and search caches.
 */
export async function sendOwnerStatusCommand(
  queryClient: QueryClient,
  { section, id, version, actionId }: OwnerStatusCommand,
): Promise<void> {
  const request = statusRequestFor(section, actionId)
  if (!request) {
    throw new Error(`Owner action "${actionId}" does not change a ${section} listing's status`)
  }
  await request(id, version)
  showInHome(section, id, OWNER_STATUS_TARGET[actionId] === 'ACTIVE')
  await invalidateSectionListing(queryClient, section, id)
}

/** The sections whose detail screen runs owner actions through useListingOwnerStatusActions. */
export type DetailOwnerSection = Exclude<OwnerStatusSection, 'car'>

/** The cache key prefix of a listing's detail query (both the signed-in and the guest entry). */
export function ownerListingDetailQueryPrefix(section: DetailOwnerSection, id: string): readonly string[] {
  switch (section) {
    case 'bus':
      return busQueryKeys.detailPrefix(id)
    case 'equipment':
      return equipmentQueryKeys.detailPrefix(id)
    case 'part':
      return partQueryKeys.detailPrefix(id)
    case 'service':
      return serviceQueryKeys.detailPrefix(id)
  }
}

function deleteRequest(section: OwnerStatusSection, id: string): Promise<unknown> {
  switch (section) {
    case 'car':
      return listingsApi.remove(id)
    case 'bus':
      return busesApi.remove(id)
    case 'equipment':
      return equipmentApi.remove(id)
    case 'part':
      return partsApi.remove(id)
    case 'service':
      return servicesApi.remove(id)
  }
}

/** Deletes an owned listing, then drops its detail cache and refreshes the section's lists. */
export async function deleteOwnedListing(
  queryClient: QueryClient,
  section: OwnerStatusSection,
  id: string,
): Promise<void> {
  await deleteRequest(section, id)
  showInHome(section, id, false)
  await invalidateSectionListing(queryClient, section, id, { removeDetail: true })
}
