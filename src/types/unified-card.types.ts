import type { ContactEntityType } from '../hooks/listing-detail/useListingContact'
import type { Listing } from './listing.types'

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
  condition?: string
  details?: { icon: string; value: string }[]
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
  /** Rental cards only. Mappers do not set it; raw `Listing` rows and search hits carry it. */
  withDriver?: boolean
  whatsappEnabled?: boolean
  href?: string
  createdAt?: string
}

/**
 * What the car/bus/equipment cards really receive: raw `Listing` rows from the
 * browse pages and horizontal lists, or a mapped `UnifiedCardItem` (public profile).
 */
export type ListingCardInput = Listing | UnifiedCardItem
