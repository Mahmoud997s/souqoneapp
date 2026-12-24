import type { BaseDetailViewModel, LocationView, PriceRange } from './listingDetail.types'

export interface ServicePriceViewModel {
  text: string
  /** What the number is: a range, a starting price, a fixed one. */
  caption: string
  range?: PriceRange
}

export interface ServiceWebsiteViewModel {
  url: string
  displayUrl: string
}

export interface ServiceDetailViewModel
  extends Pick<
    BaseDetailViewModel,
    | 'id'
    | 'version'
    | 'status'
    | 'title'
    | 'description'
    | 'images'
    | 'seller'
    | 'whatsappEnabled'
    | 'postedAtLabel'
    | 'viewCount'
  > {
  serviceTypeLabel: string
  providerTypeLabel?: string
  providerName?: string
  isHomeService: boolean
  /** By name. */
  specializations: string[]
  /** A service's price is never marked negotiable. */
  price: ServicePriceViewModel & { isNegotiable: false }
  /** The days by name and the hours as «HH:mm», the same on every working day. */
  workingHours: { days: string[]; open: string | null; close: string | null }
  location: LocationView & { address?: string }
  website?: ServiceWebsiteViewModel
}
