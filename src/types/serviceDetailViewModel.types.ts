import type { ListingStatus } from '../utils/listing-detail/listingStatus'
import type { LocationView } from './listingDetail.types'

export interface ServicePriceViewModel {
  amountLabel: string
  typeLabel?: string
  isRange: boolean
  formattedRange?: string
  fromLabel?: string
  toLabel?: string
}

export interface ServiceScheduleViewModel {
  hasSchedule: boolean
  workingDays: string[]
  workingDaysSummary: string
  workingHoursLabel?: string
  isOpenHoursProvided: boolean
}

export interface ServiceLocationViewModel extends LocationView {
  address?: string
}

export interface ServiceWebsiteViewModel {
  url: string
  displayUrl: string
}

export interface ServiceSellerViewModel {
  id: string
  name: string
  username: string
  avatarUrl?: string
  isVerified: boolean
  memberSinceLabel?: string
  governorate?: string
}

export interface ServiceDetailViewModel {
  id: string
  version: number
  status: ListingStatus
  title: string
  serviceType: string
  serviceTypeLabel: string
  providerType?: string
  providerTypeLabel?: string
  providerName?: string
  isHomeService: boolean
  homeServiceLabel?: string
  specializations: string[]
  description: string
  price: ServicePriceViewModel
  workingSchedule: ServiceScheduleViewModel
  images: string[]
  location: ServiceLocationViewModel
  website?: ServiceWebsiteViewModel
  seller: ServiceSellerViewModel
  whatsappEnabled: boolean
  postedAtLabel: string
  viewCount: number
}
