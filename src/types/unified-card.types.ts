import type { ContactEntityType } from '../hooks/listing-detail/useListingContact'

export interface UnifiedCardItem {
  id: string
  title: string
  price?: number
  priceText?: string
  priceLabel?: string
  isPriceNegotiable?: boolean
  currency?: string
  governorate?: string
  images: string[]
  imageCount?: number
  category?: string
  listingType?: string
  /**
   * The condition code as the server sends it (NEW, USED, ...). Each card turns it into its
   * own words, so the mapper never stores a translated label here.
   */
  condition?: string
  description?: string
  raw?: any
  isPremium?: boolean
  isElite?: boolean
  isFavorite?: boolean
  isVerified?: boolean
  /**
   * Seller identity, flattened on purpose: the card memo comparator
   * (`areShallowRecordsEqual`) compares top-level fields with `!==`, so a nested
   * `seller` object would defeat memoization. Absent when the source (e.g. a
   * search document) does not carry the owner's name.
   */
  sellerId?: string
  sellerName?: string
  sellerAvatarUrl?: string
  /** Entity type the chat/contact API expects for this card's vertical. */
  contactEntityType?: ContactEntityType
  /** Rental cards only: driver (cars, buses) or operator (equipment) comes with the rental. */
  withDriver?: boolean
  whatsappEnabled?: boolean
  href?: string
  createdAt?: string
  /** Listing status as the server sends it (ACTIVE, SOLD, ARCHIVED, SUSPENDED, ...). */
  status?: string
  /** Vehicle specs the car, bus and equipment cards show, copied from the server row by the mappers. */
  make?: string
  model?: string
  year?: number
  mileage?: number
  /** Gearbox code (AUTOMATIC, MANUAL, ...). */
  transmission?: string
  /** Buses: number of seats. */
  capacity?: number
  /** Buses: bus type code (COACH, MINIBUS, ...). */
  busType?: string
  /** Equipment: hours of use. */
  hoursUsed?: number
}
