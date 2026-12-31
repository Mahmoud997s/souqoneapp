import type { ListingPlace } from '../store/listingDraftStore'
import type { FormPhoto } from '../utils/imageUpload'

/** What the service form holds; typed numbers and times stay as their words until they are sent. */
export interface ServiceFormData extends ListingPlace {
  serviceType: string
  providerType: string
  providerName: string
  images: FormPhoto[]
  title: string
  description: string
  specializations: string[]
  isHomeService: boolean
  workingDays: string[]
  /** `HH:mm`, or empty when not said. */
  workingHoursOpen: string
  workingHoursClose: string
  priceFrom: string
  priceTo: string
  address: string
  website: string
  operationId?: string
  version?: number
}
