import type { SellerView, LocationView, SpecItemView } from './listingDetail.types'
import type { ListingStatus } from '../utils/listing-detail/listingStatus'

export interface OperatorCertificationItem {
  key: string
  label: string
  imageUrl?: string
}

export interface OperatorRatesView {
  dailyRate?: number
  hourlyRate?: number
  currency: string
  isNegotiable: boolean
  primaryLabel: string
}

export interface OperatorPendingDeletionView {
  id: string
  requestedAt: string
  requestedAtLabel: string
}

export interface OperatorDetailViewModel {
  id: string
  title: string
  description: string

  operatorTypeLabel: string

  /** The machines they work on, by name, and what they add to them in their own words. */
  equipment: string[]
  specializations: string[]

  experienceYears?: number

  certifications: OperatorCertificationItem[]

  rates: OperatorRatesView

  profileImageUrl?: string | null

  seller: SellerView
  location: LocationView

  whatsappEnabled: boolean
  isAvailableForWork: boolean
  viewCount: number
  postedAtLabel: string

  status: ListingStatus
  isOnline: boolean
  /** The owner's rating as the server sums it up. Null when nobody rated them. */
  averageRating: number | null
  reviewCount: number

  pendingDeletion: OperatorPendingDeletionView | null
}
