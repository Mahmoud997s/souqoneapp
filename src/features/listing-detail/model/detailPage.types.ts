import type { Ionicons } from '@expo/vector-icons'
import type { ReportableListingModel } from '../../../types/moderation.types'
import type { SimilarSection } from '../../../hooks/listing-detail/useSimilarCards'
import type { ContactEntityType } from '../../../types/contact.types'
import type { GalleryImage, SellerView } from '../../../types/listingDetail.types'
import type { GalleryCategory } from '../../../constants/listing-detail/galleryCategory'

export type IconName = keyof typeof Ionicons.glyphMap

export interface LabelValue {
  label: string
  value: string
}

export interface Fact extends LabelValue {
  icon: IconName
}

export interface Feature {
  label: string
  icon: IconName
}

export interface SummaryPrice {
  /** What the number is: the asked price, the rent, the expected budget. */
  caption: string
  text: string
  isNegotiable: boolean
}

export interface Summary {
  tags: readonly string[]
  title: string
  price: SummaryPrice
  place: string
  postedAt: string
  views: number
}

export interface Rental {
  rates: readonly LabelValue[]
  terms: readonly LabelValue[]
}

export interface Place {
  text: string
  /** Absent when the ad has no point on the map. */
  point?: { latitude: number; longitude: number }
}

export type NoticeTone = 'closed' | 'warning'

export interface Notice {
  tone: NoticeTone
  text: string
}

/** One card of the page. A card with nothing to say is never built. */
export type DetailBlock =
  | { kind: 'notice'; notice: Notice }
  | { kind: 'hidden'; reason: string | null }
  | { kind: 'ownerStrip' }
  | { kind: 'summary'; summary: Summary }
  | { kind: 'facts'; facts: readonly Fact[] }
  | { kind: 'description'; text: string }
  | { kind: 'specs'; items: readonly LabelValue[] }
  | { kind: 'rental'; rental: Rental }
  | { kind: 'features'; features: readonly Feature[] }
  | { kind: 'location'; place: Place }
  | { kind: 'seller'; seller: SellerView; canReveal: boolean }
  | { kind: 'rating'; sellerId: string; canRate: boolean }
  | { kind: 'similar'; section: SimilarSection; browseRoute: string }
  | { kind: 'safety'; title: string; tips: readonly string[]; reportModel: ReportableListingModel | null }

export type DetailBar = 'contact' | 'owner' | 'closed'

export interface DetailIdentity {
  id: string
  section: SimilarSection
  entityType: ContactEntityType
  /** The page's own route, for coming back after signing in. */
  route: string
  /** The section's list of ads. */
  browseRoute: string
}

export interface DetailPageModel extends DetailIdentity {
  title: string
  images: GalleryImage[]
  category: GalleryCategory
  whatsappEnabled: boolean
  /** Someone asking to buy or rent, not offering. */
  isRequest: boolean
  blocks: readonly DetailBlock[]
  bar: DetailBar
  isOwner: boolean
}
