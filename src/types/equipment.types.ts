import { UserSummary } from './auth.types'
import { ListingImage } from './listing.types'
import { DealType } from '../constants/options/dealType'

// Matches EquipmentType enum in Prisma
export type EquipmentType =
  | 'EXCAVATOR'
  | 'CRANE'
  | 'LOADER'
  | 'BULLDOZER'
  | 'FORKLIFT'
  | 'CONCRETE_MIXER'
  | 'GENERATOR'
  | 'COMPRESSOR'
  | 'SCAFFOLDING'
  | 'WELDING_MACHINE'
  | 'TRUCK'
  | 'DUMP_TRUCK'
  | 'WATER_TANKER'
  | 'LIGHT_EQUIPMENT'
  | 'OTHER_EQUIPMENT'

// Matches OperatorType enum in Prisma
export type OperatorType = 'DRIVER' | 'OPERATOR' | 'TECHNICIAN' | 'MAINTENANCE'

// Matches ListingStatus enum in Prisma
export type ListingStatus = 'ACTIVE' | 'PENDING' | 'REJECTED' | 'SOLD' | 'RENTED' | 'ARCHIVED' | 'EXPIRED'

export interface EquipmentListing {
  id: string
  title: string
  slug: string
  description: string

  equipmentType: EquipmentType
  dealType: DealType

  // Technical Specs
  make?: string
  model?: string
  year?: number
  condition?: string
  hoursUsed?: number
  capacity?: string
  power?: string
  weight?: string
  features?: string[]

  // Pricing (Sale & Rent)
  price?: number
  dailyPrice?: number
  monthlyPrice?: number
  currency: string
  isPriceNegotiable: boolean
  withOperator: boolean
  deliveryAvailable: boolean

  // WANTED specific fields
  budgetMin?: number
  budgetMax?: number
  rentalDuration?: string
  startDate?: string
  endDate?: string
  quantity?: number
  siteDetails?: string

  // Location
  governorate?: string
  city?: string
  governorateId?: number | null
  wilayaId?: number | null
  governorateRef?: { id: number; nameAr: string; nameEn?: string } | null
  wilayaRef?: { id: number; nameAr: string; nameEn?: string } | null
  latitude?: number
  longitude?: number

  // Contact
  whatsappEnabled?: boolean

  status: ListingStatus
  isPremium: boolean
  featuredUntil?: string
  viewCount: number

  userId: string
  user?: UserSummary

  images: ListingImage[]

  createdAt: string
  updatedAt: string
}

export interface OperatorListing {
  id: string
  userId: string
  user?: UserSummary & {
    isVerified?: boolean
    avatarUrl?: string
    avatar?: string
    displayName?: string
    name?: string
  }

  operatorType: OperatorType
  title: string
  slug?: string
  description: string

  experienceYears?: number
  specializations?: string[]
  certifications?: string[]
  equipmentTypes?: (EquipmentType | string)[]

  dailyRate?: number
  hourlyRate?: number
  currency?: string
  isPriceNegotiable?: boolean
  isNegotiable?: boolean
  profileImageUrl?: string | null

  governorate?: string
  city?: string
  governorateId?: number
  wilayaId?: number
  governorateRef?: { id: number; nameAr: string; nameEn: string }
  wilayaRef?: { id: number; nameAr: string; nameEn: string }
  latitude?: number
  longitude?: number

  whatsappEnabled?: boolean
  isOnline?: boolean
  /** The owner's own switch: false keeps the listing visible, marked and listed last. */
  isAvailableForWork: boolean

  status?: ListingStatus
  isPremium?: boolean
  featuredUntil?: string
  viewCount?: number
  pendingDeletionRequest?: {
    id: string
    createdAt: string
    status: 'PENDING'
  } | null

  createdAt?: string
  updatedAt?: string
}

/**
 * An operator row as it reaches the card mapper: from /operators, my operators, favorites,
 * search hits and home feed cards. The shapes differ (search hits send `createdAt` as epoch
 * milliseconds, null location refs, string rates), so every field but `id` is read as unknown
 * and checked by the mapper, which is the trust boundary between the server JSON and the card.
 */
export interface OperatorCardSource {
  id: string
  title?: unknown
  operatorType?: unknown
  dailyRate?: unknown
  hourlyRate?: unknown
  currency?: unknown
  isPriceNegotiable?: unknown
  images?: unknown
  isPremium?: unknown
  whatsappEnabled?: unknown
  /** Legacy rows only: the API's sanitize interceptor strips this number today. */
  whatsapp?: unknown
  isFavorite?: unknown
  experienceYears?: unknown
  equipmentTypes?: unknown
  certifications?: unknown
  profileImageUrl?: unknown
  isOnline?: unknown
  isAvailableForWork?: unknown
  averageRating?: unknown
  reviewCount?: unknown
  createdAt?: unknown
  governorate?: unknown
  city?: unknown
  governorateRef?: unknown
  wilayaRef?: unknown
  /** Owner fields, read by the shared seller resolver. */
  userId?: unknown
  sellerId?: unknown
  ownerId?: unknown
  authorId?: unknown
  isOwn?: unknown
  isVerified?: unknown
  user?: unknown
  seller?: unknown
  raw?: unknown
}

export interface EquipmentBid {
  id: string
  amount: number
  message?: string
  equipmentId: string
  userId: string
  user?: UserSummary
  createdAt: string
  updatedAt: string
}
