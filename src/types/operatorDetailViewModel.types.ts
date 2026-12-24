import type { SellerView, LocationView, SpecItemView } from './listingDetail.types'
import type { ListingStatus } from '../utils/listing-detail/listingStatus'
import type { EquipmentType } from './equipment.types'

export interface OperatorCertificationItem {
  key: string
  label: string
  imageUrl?: string
}

export interface OperatorEquipmentTypeChip {
  value: EquipmentType
  label: string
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
  status: string
}

export interface OperatorDetailViewModel {
  id: string
  title: string
  description: string

  operatorTypeLabel: string

  specializations: string[]
  experienceYears?: number

  equipmentTypes: OperatorEquipmentTypeChip[]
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
