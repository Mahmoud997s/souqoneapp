import type { ContactEntityType } from './contact.types'

export interface UnifiedCardItem {
  id: string
  title: string
  price?: number
  priceText?: string
  priceLabel?: string
  /**
   * Cars, buses and equipment: the rental period prices from the server row, kept only when
   * above zero. A rental card shows the daily price, then the monthly one, after `priceLabel`.
   */
  dailyPrice?: number
  monthlyPrice?: number
  isPriceNegotiable?: boolean
  currency?: string
  governorate?: string
  images: string[]
  imageCount?: number
  category?: string
  dealType?: string
  hasContract?: boolean
  entityKind?: 'OPERATOR'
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
  /**
   * The owner's id as the server row names it (userId, sellerId, ownerId, authorId, then the
   * user or seller object), so the owner check never reads `raw`.
   */
  ownerId?: string
  /** The backend's own answer for the viewer, when it sent one (search hits carry no owner id). */
  isOwn?: boolean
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
  /** Cars: fuel code (PETROL, DIESEL, ...). */
  fuelType?: string
  /** Buses: number of seats. */
  capacity?: number
  /** Buses: bus type code (COACH, MINIBUS, ...). */
  busType?: string
  /** Equipment: hours of use. */
  hoursUsed?: number
  /** Equipment: equipment type code (EXCAVATOR, LOADER, ...). */
  equipmentType?: string
  /** Parts: category code (ENGINE, BRAKES, ...). */
  partCategory?: string
  /** Parts: true for an original (agency) part, false for commercial; absent when unknown. */
  isOriginal?: boolean
  partNumber?: string
  /** Parts: make ids or names the part fits; the card turns them into names with the makes catalog. */
  compatibleMakes?: string[]
  /** Parts: the models the part fits, ready to show ("Camry، Corolla"). */
  compatibleModelsText?: string
  yearFrom?: number
  yearTo?: number
  hasWarranty?: boolean
  warrantyDuration?: string
  /** Parts: vehicle type codes the part fits (CAR, BUS, EQUIPMENT). */
  compatibleVehicleTypes?: string[]
  /** Services: the highest price, when the provider gave a range or only a top price. */
  priceTo?: number
  providerName?: string
  /** Services: provider type code (WORKSHOP, INDIVIDUAL, MOBILE, COMPANY). */
  providerType?: string
  /** Services: service type code (MAINTENANCE, CAR_WASH, ...). */
  serviceType?: string
  isHomeService?: boolean
  workingHoursOpen?: string
  workingHoursClose?: string
  /** Services: the days the provider works, as the server stores them ('السبت', 'الأحد', ...). */
  workingDays?: string[]
  /** Operators: role code (DRIVER, OPERATOR, ...). */
  operatorType?: string
  /** Operators: years of experience, when above zero. */
  experienceYears?: number
  /** Operators: equipment type codes the operator works with. */
  equipmentTypes?: string[]
  /** Operators: how many certificates the operator listed. */
  certificationCount?: number
  /** Operators: the listing's own photo, shown before the owner's avatar. */
  profileImageUrl?: string
  /** Operators: the backend's presence flag. */
  isOnline?: boolean
  /** Operators: the owner's own "available for work" switch. */
  isAvailableForWork?: boolean
  averageRating?: number
  reviewCount?: number
}
