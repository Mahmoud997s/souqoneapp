import type { ReportableListingModel } from '../../../types/moderation.types'
import type { BaseDetailViewModel, SellerView } from '../../../types/listingDetail.types'
import type { DetailSubject } from './detailSection'
import type {
  ContractCard,
  DetailIdentity,
  DetailPageModel,
  Certificate,
  Fact,
  FeatureList,
  LabelValue,
  OperatorProfile,
  Place,
  Rates,
  Rating,
  Rental,
  Summary,
  Website,
  WorkingHours,
} from './detailPage.types'

/** What only an operator's page says. */
export interface OperatorContent {
  profile: OperatorProfile
  isAvailable: boolean
  certificates: readonly Certificate[]
  rates: Rates
  /** Null when nobody rated them. */
  rating: Rating | null
  /** When the owner's request to delete was made, as words. Null when there is none. */
  deletionRequestedLabel: string | null
}

export interface SafetyAdvice {
  title: string
  tips: readonly string[]
}

/**
 * What a section says about one of its ads. It decides nothing about the page: which cards are shown, in
 * what order and to whom is buildDetailPage's.
 */
export interface SectionContent extends DetailIdentity, Pick<DetailPageModel, 'images' | 'category' | 'whatsappEnabled' | 'requestLabel'> {
  subject: DetailSubject
  status: BaseDetailViewModel['status']
  hiddenByModeration: boolean
  moderationReason: string | null
  createdAt: string | null
  summary: Summary
  facts: readonly Fact[]
  description: string
  specsTitle: string
  specs: readonly LabelValue[]
  rental: Rental | null
  /** What someone asking for equipment needs: budget, length, dates. */
  wanted: readonly LabelValue[]
  contract: ContractCard | null
  features: FeatureList
  /** Null on an ad that keeps no working hours. */
  schedule: WorkingHours | null
  website: Website | null
  place: Place | null
  seller: SellerView
  /** Set on an operator, whose page has its own cards. */
  operator?: OperatorContent
  reportModel: ReportableListingModel
  safety: { buyer: SafetyAdvice; owner: SafetyAdvice }
}
