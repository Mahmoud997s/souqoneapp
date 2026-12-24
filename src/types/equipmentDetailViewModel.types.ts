import type { BaseDetailViewModel, SpecItemView } from './listingDetail.types'
import type { DealType } from '../constants/options/dealType'

export interface EquipmentRentalView {
  dailyPriceFormatted?: string
  monthlyPriceFormatted?: string
  operatorLabel: string
  deliveryAvailable: boolean
}

export interface EquipmentWantedView {
  budgetMin?: number
  budgetMax?: number
  budgetRangeFormatted?: string
  rentalDurationLabel?: string
  startDate?: string
  endDate?: string
  quantityFormatted?: string
  siteDetails?: string
}

export interface EquipmentDetailViewModel extends BaseDetailViewModel {
  dealType: DealType
  equipmentTypeLabel: string
  make?: string
  year?: number
  hoursUsed?: number
  specItems: SpecItemView[]
  featureLabels: string[]
  rental: EquipmentRentalView | null
  wanted: EquipmentWantedView | null
}
