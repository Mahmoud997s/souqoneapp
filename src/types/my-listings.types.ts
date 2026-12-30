import type { DealType } from '../constants/options/dealType'
import type { ListingStatus } from '../utils/listing-detail/listingStatus'
import { UnifiedCardItem } from './unified-card.types'

export type MyListingEntityType =
  | 'car'
  | 'bus'
  | 'equipment'
  | 'operator'
  | 'part'
  | 'service'
  | 'job'

export type MyListingStatus = ListingStatus

/** The sections of my listings, by the names the server counts them under. */
export type MySection = 'cars' | 'buses' | 'equipment' | 'parts' | 'services' | 'operators'

/** How many listings the owner has, in all and by section and status. */
export interface ListingCounts {
  total: number
  sections: Record<MySection, { total: number; statuses: Record<MyListingStatus, number> }>
}

/** What a section's own list takes. The services have no deal type. */
export interface MyListingsParams {
  page?: number
  limit?: number
  status?: MyListingStatus
  dealType?: DealType
}

export interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface PaginatedResult<T> {
  items: T[]
  meta: PaginationMeta
}

export interface MyListingItem {
  id: string
  entityType: MyListingEntityType
  rawStatus: string
  title: string
  thumbnail?: string
  updatedAt: string
  /** The original raw backend entity */
  raw: unknown
  /** The mapped UnifiedCardItem (for cards that consume UnifiedCardItem) */
  mapped?: UnifiedCardItem
  /** Optimistic Concurrency Control version */
  version?: number
  /** Owner-only moderation hide status from backend */
  hiddenByModeration?: boolean
  moderationReason?: string | null
  /** Pending deletion request for Operators (optional until backend supports it) */
  pendingDeletionRequest?: {
    id: string
    createdAt: string
    status: string
  }
}

/** What a card in my listings asks its screen to do. Each stays the same function, so a card draws again only for its own row. */
export interface MyListingCardHandlers {
  onOpen: (item: MyListingItem) => void
  onEdit: (item: MyListingItem) => void
  /** "⋯": the status changes and the delete. */
  onMenu: (item: MyListingItem) => void
  isBusy: (item: MyListingItem) => boolean
}
