import type { Ionicons } from '@expo/vector-icons'
import type { ReportableListingModel } from '../../../types/moderation.types'
import type { CountWords } from '../../../utils/countAr'
import type { SimilarSection } from '../data/useSimilarCards'
import type { ContactEntityType } from '../../../types/contact.types'
import type { GalleryImage, PriceRange, SellerView } from '../../../types/listingDetail.types'
import type { GalleryCategory } from '../../../constants/listing-detail/galleryCategory'
import type { DetailSubject } from './detailSection'
import type { OwnerCardStatus } from '../../../utils/listing-status/ownerCardState'

export type IconName = keyof typeof Ionicons.glyphMap

export interface LabelValue {
  label: string
  value: string
}

export interface Fact extends LabelValue {
  icon: IconName
}

export interface Tag {
  label: string
  /** The kind of deal stands out; the others are quiet. */
  icon?: IconName
}

export interface SummaryPrice {
  /** What the number is: the asked price, the rent, the expected budget. */
  caption: string
  text: string
  isNegotiable: boolean
  /** Set where the price is a range, which the summary shows as its two ends. */
  range?: PriceRange
}

export interface Summary {
  tags: readonly Tag[]
  title: string
  price: SummaryPrice
  place: string
  postedAt: string
  views: number
}

export interface Rental {
  rates: readonly LabelValue[]
  terms: readonly LabelValue[]
  /** Said beside the card's title: whether an operator comes with it. */
  badge: string | null
  /** Which of CANCELLATION_POLICIES, or null when the ad names none. */
  cancellation: number | null
}

/** A working contract sold with the ad. Its numbers are for members only. */
export type ContractCard =
  | { isLocked: true }
  | {
      isLocked: false
      client: string | null
      monthlyIncome: string
      remainingIncome: string | null
      /** The remaining income as a share of the asked price. */
      recoveryPercent: number | null
      annualYieldPercent: number | null
      paybackMonths: number | null
      /** Null when neither an end date nor a length was given. */
      monthsLeft: number | null
      durationMonths: number | null
      endsOn: string | null
    }

/** A list of short words about the ad, under its own heading. */
export interface FeatureList {
  title: string
  /** What one of them is called in the count beside the heading. Null when they are not counted. */
  unit: CountWords | null
  items: readonly string[]
}

/** The days a service works and its hours, the same on every working day. */
export interface WorkingHours {
  days: readonly string[]
  open: string | null
  close: string | null
}

export interface ScheduleRow {
  day: string
  hours: string
  isToday: boolean
}

export interface Schedule {
  rows: readonly ScheduleRow[]
  /** Null when the days or the hours are not fully known. */
  isOpenNow: boolean | null
}

export interface Website {
  url: string
  displayUrl: string
}

/** Who the operator is, at the top of their page. */
export interface OperatorProfile {
  name: string
  imageUrl: string | null
  isVerified: boolean
  isOnline: boolean
  role: string
  /** A big number over what it counts. */
  stats: readonly LabelValue[]
  place: string
}

/** The average the server keeps, and how many gave it. */
export interface Rating {
  average: number
  count: number
}

export interface Certificate {
  key: string
  label: string
  /** The document itself, when the operator uploaded one. */
  imageUrl: string | null
}

export interface Rates {
  rates: readonly LabelValue[]
  isNegotiable: boolean
}

export interface Place {
  text: string
  /** Absent when the ad has no point on the map. */
  point?: { latitude: number; longitude: number }
}

export type NoticeTone = 'warning' | 'danger'

export interface Notice {
  tone: NoticeTone
  title: string
  text: string
}

/** One card of the page. A card with nothing to say is never built. */
export type DetailBlock =
  | { kind: 'notice'; notice: Notice }
  | { kind: 'hidden'; ownNoun: string; reason: string | null }
  | { kind: 'ownerStrip'; noun: string; status: OwnerCardStatus }
  | { kind: 'summary'; summary: Summary }
  | { kind: 'facts'; facts: readonly Fact[] }
  /** Under a notice the card stands clear of the cover, so that the notice is read whole. */
  | { kind: 'profile'; profile: OperatorProfile; isUnderNotice: boolean }
  | { kind: 'pendingDeletion'; requestedAtLabel: string }
  | { kind: 'availability'; isAvailable: boolean }
  | { kind: 'certificates'; certificates: readonly Certificate[] }
  | { kind: 'rates'; rates: Rates }
  | { kind: 'reviews'; operatorId: string; rating: Rating | null }
  | { kind: 'description'; title: string; text: string; rows?: readonly LabelValue[] }
  | { kind: 'specs'; title: string; items: readonly LabelValue[] }
  | { kind: 'rental'; rental: Rental }
  | { kind: 'wanted'; rows: readonly LabelValue[] }
  | { kind: 'contract'; contract: ContractCard }
  | { kind: 'features'; features: FeatureList }
  | { kind: 'schedule'; schedule: Schedule }
  | { kind: 'website'; website: Website }
  | { kind: 'location'; place: Place }
  | { kind: 'seller'; seller: SellerView; canReveal: boolean }
  | { kind: 'rating'; userId: string; canRate: boolean; who: string; reviewsRoute: string }
  | { kind: 'similar'; section: SimilarSection; browseRoute: string }
  | { kind: 'safety'; noun: string; title: string; tips: readonly string[]; reportModel: ReportableListingModel | null }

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
  priceLabel: string
  images: GalleryImage[]
  category: GalleryCategory
  cover: DetailSubject['cover']
  whatsappEnabled: boolean
  /** Said in place of the photos by someone asking to buy or rent. Null on an offer. */
  requestLabel: string | null
  /** Said over the photos of an ad that is done with. */
  closedLabel: string | null
  blocks: readonly DetailBlock[]
  bar: DetailBar
  isOwner: boolean
  /** The admins hid it: the owner can edit, delete or ask support, not move it between states. */
  isHidden: boolean
}
