/** The two ends of a price given as a range, the currency standing beside the higher one. */
export interface PriceRange {
  from: string
  to: string
  unit: string
}

/** One rate of a rental, as a number and as it is written. */
export interface RateView {
  amount: number
  formatted: string
  label: string
}

export interface PriceView {
  amount: number
  currency: string
  fullPriceLabel: string
  isNegotiable: boolean
  dailyRate?: RateView
  monthlyRate?: RateView
}

export interface GalleryImage {
  id: string
  url: string
  order: number
  isPrimary: boolean
}

export interface LocationView {
  governorateName?: string
  wilayaName?: string
  fullLocationText: string
  latitude?: number
  longitude?: number
}

export interface SellerView {
  id: string
  name: string
  avatarUrl?: string
  isVerified: boolean
  memberSinceLabel: string
}

export interface SpecItemView {
  key: string
  label: string
  value: string
}

export interface SpecSectionView {
  title: string
  items: SpecItemView[]
}

export interface BaseDetailViewModel {
  id: string
  version: number
  status: 'DRAFT' | 'ACTIVE' | 'SOLD' | 'RENTED' | 'ARCHIVED' | 'SUSPENDED'
  title: string
  description: string
  dealType?: 'SALE' | 'RENTAL' | 'WANTED' | string
  conditionLabel?: string
  price: PriceView
  images: GalleryImage[]
  location: LocationView
  seller: SellerView
  whatsappEnabled: boolean
  postedAtLabel: string
  viewCount: number
}
