import { User } from './auth.types'

export interface PublicProfileCounts {
  listings: number
  busListings: number
  equipmentListings: number
  operatorListings: number
  spareParts: number
  carServices: number
  driverJobs: number
}

export interface PublicProfile extends User {
  _count: PublicProfileCounts
  totalListings: number
  averageRating?: number | null
  reviewCount?: number
  /** Sent only while the account shows it. */
  whatsapp?: string | null
  /** The account's operator card, when it has one that is shown. */
  operatorListingId?: string | null
  /** Whether the signed-in viewer has blocked this account. */
  isBlockedByMe?: boolean
}
