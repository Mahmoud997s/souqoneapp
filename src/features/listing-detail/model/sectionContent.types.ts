import type { ReportableListingModel } from '../../../types/moderation.types'
import type { BaseDetailViewModel, SellerView } from '../../../types/listingDetail.types'
import type {
  ContractCard,
  DetailIdentity,
  DetailPageModel,
  Fact,
  FeatureList,
  LabelValue,
  Place,
  Rental,
  Summary,
  Website,
  WorkingHours,
} from './detailPage.types'

export interface SafetyAdvice {
  title: string
  tips: readonly string[]
}

/**
 * What a section says about one of its ads. It decides nothing about the page: which cards are shown, in
 * what order and to whom is buildDetailPage's.
 */
export interface SectionContent extends DetailIdentity, Pick<DetailPageModel, 'images' | 'category' | 'whatsappEnabled' | 'requestLabel'> {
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
  reportModel: ReportableListingModel
  safety: { buyer: SafetyAdvice; owner: SafetyAdvice }
}
