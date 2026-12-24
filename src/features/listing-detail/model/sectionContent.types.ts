import type { ReportableListingModel } from '../../../types/moderation.types'
import type { BaseDetailViewModel, SellerView } from '../../../types/listingDetail.types'
import type { DetailIdentity, DetailPageModel, Fact, Feature, LabelValue, Place, Rental, Summary } from './detailPage.types'

export interface SafetyAdvice {
  title: string
  tips: readonly string[]
}

/**
 * What a section says about one of its ads. It decides nothing about the page: which cards are shown, in
 * what order and to whom is buildDetailPage's.
 */
export interface SectionContent extends DetailIdentity, Pick<DetailPageModel, 'images' | 'category' | 'whatsappEnabled' | 'isRequest'> {
  status: BaseDetailViewModel['status']
  hiddenByModeration: boolean
  moderationReason: string | null
  createdAt: string | null
  summary: Summary
  facts: readonly Fact[]
  description: string
  specs: readonly LabelValue[]
  rental: Rental | null
  features: readonly Feature[]
  place: Place | null
  seller: SellerView
  reportModel: ReportableListingModel
  safety: { buyer: SafetyAdvice; owner: SafetyAdvice }
}
