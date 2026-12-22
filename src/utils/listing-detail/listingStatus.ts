import type { BaseDetailViewModel } from '../../types/listingDetail.types'

export type ListingStatus = BaseDetailViewModel['status']

const LISTING_STATUSES: readonly ListingStatus[] = ['DRAFT', 'ACTIVE', 'SOLD', 'RENTED', 'ARCHIVED', 'SUSPENDED']

/** The server's listing status, case-insensitive; anything unknown reads as ACTIVE. */
export function parseListingStatus(value: unknown): ListingStatus {
  const upper = typeof value === 'string' ? value.toUpperCase() : ''
  return LISTING_STATUSES.find((status) => status === upper) ?? 'ACTIVE'
}
