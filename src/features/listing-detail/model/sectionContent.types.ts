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
export interface OperatorDetails {
  profile: OperatorProfile
  isAvailable: boolean
  /** The machines they work on and what else they do, for those they gave. */
  skills: readonly LabelValue[]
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
 * What every section says about one of its ads. It decides nothing about the page: which cards are shown, in
 * what order and to whom is buildDetailPage's.
 */
interface CommonContent extends DetailIdentity, Pick<DetailPageModel, 'images' | 'category' | 'whatsappEnabled' | 'requestLabel'> {
  subject: DetailSubject
  status: BaseDetailViewModel['status']
  hiddenByModeration: boolean
  moderationReason: string | null
  createdAt: string | null
  summary: Summary
  description: string
  place: Place | null
  seller: SellerView
  reportModel: ReportableListingModel
  safety: { buyer: SafetyAdvice; owner: SafetyAdvice }
}

/** A thing offered or asked for. */
export interface AdContent extends CommonContent {
  operator?: undefined
  facts: readonly Fact[]
  specsTitle: string
  specs: readonly LabelValue[]
  rental: Rental | null
  /** What someone asking for equipment needs: budget, length, dates. */
  wanted: readonly LabelValue[]
  contract: ContractCard | null
  /** Null on an ad that keeps no working hours. */
  schedule: WorkingHours | null
  website: Website | null
  features: FeatureList
}

/** A person, whose page has its own cards. */
export interface OperatorPageContent extends CommonContent {
  operator: OperatorDetails
}

export type SectionContent = AdContent | OperatorPageContent
