import React from 'react'
import type { DetailBlock } from '../model/detailPage.types'
import { DescriptionBlock } from './blocks/DescriptionBlock'
import { FactsBlock } from './blocks/FactsBlock'
import { FeaturesBlock } from './blocks/FeaturesBlock'
import { LocationBlock } from './blocks/LocationBlock'
import { ContractBlock } from './blocks/ContractBlock'
import { AvailabilityBlock } from './blocks/AvailabilityBlock'
import { CertificatesBlock } from './blocks/CertificatesBlock'
import { HiddenBlock, NoticeBlock, OwnerStripBlock, PendingDeletionBlock } from './blocks/NoticeBlocks'
import { ProfileBlock } from './blocks/ProfileBlock'
import { RatesBlock } from './blocks/RatesBlock'
import { ReviewsBlock } from './blocks/ReviewsBlock'
import { RatingBlock } from './blocks/RatingBlock'
import { RentalBlock } from './blocks/RentalBlock'
import { SafetyBlock } from './blocks/SafetyBlock'
import { ScheduleBlock } from './blocks/ScheduleBlock'
import { SellerBlock, type PhoneReveal } from './blocks/SellerBlock'
import { SimilarBlock } from './blocks/SimilarBlock'
import { SpecsBlock } from './blocks/SpecsBlock'
import { SummaryBlock } from './blocks/SummaryBlock'
import { WantedBlock } from './blocks/WantedBlock'
import { WebsiteBlock } from './blocks/WebsiteBlock'

export interface DetailBlockViewProps {
  block: DetailBlock
  id: string
  route: string
  /** Only the seller's card is given it, so no other card is drawn again when a number is read. */
  phone: PhoneReveal | null
  /** Only the owner's strip is given it. */
  onManageStatus: (() => void) | null
  /** Only the pending deletion card is given it. */
  onCancelDeletion: (() => void) | null
}

/** Draws one card of the page. A card is drawn again only when what it says changes. */
export const DetailBlockView = React.memo(function DetailBlockView({ block, id, route, phone, onManageStatus, onCancelDeletion }: DetailBlockViewProps) {
  switch (block.kind) {
    case 'notice':
      return <NoticeBlock notice={block.notice} />
    case 'hidden':
      return <HiddenBlock ownNoun={block.ownNoun} reason={block.reason} />
    case 'ownerStrip':
      return <OwnerStripBlock noun={block.noun} status={block.status} onManage={onManageStatus} />
    case 'summary':
      return <SummaryBlock summary={block.summary} />
    case 'facts':
      return <FactsBlock facts={block.facts} />
    case 'description':
      return <DescriptionBlock title={block.title} text={block.text} rows={block.rows} />
    case 'profile':
      return <ProfileBlock profile={block.profile} isUnderNotice={block.isUnderNotice} />
    case 'pendingDeletion':
      return <PendingDeletionBlock requestedAtLabel={block.requestedAtLabel} onCancel={onCancelDeletion} />
    case 'availability':
      return <AvailabilityBlock isAvailable={block.isAvailable} />
    case 'certificates':
      return <CertificatesBlock certificates={block.certificates} />
    case 'rates':
      return <RatesBlock rates={block.rates} />
    case 'reviews':
      return <ReviewsBlock operatorId={block.operatorId} rating={block.rating} />
    case 'specs':
      return <SpecsBlock title={block.title} items={block.items} />
    case 'rental':
      return <RentalBlock rental={block.rental} />
    case 'wanted':
      return <WantedBlock rows={block.rows} />
    case 'contract':
      return <ContractBlock contract={block.contract} route={route} />
    case 'features':
      return <FeaturesBlock features={block.features} />
    case 'schedule':
      return <ScheduleBlock schedule={block.schedule} />
    case 'website':
      return <WebsiteBlock website={block.website} />
    case 'location':
      return <LocationBlock place={block.place} />
    case 'seller':
      return <SellerBlock seller={block.seller} phone={phone} />
    case 'rating':
      return <RatingBlock userId={block.userId} canRate={block.canRate} who={block.who} reviewsRoute={block.reviewsRoute} />
    case 'similar':
      return <SimilarBlock section={block.section} id={id} browseRoute={block.browseRoute} />
    case 'safety':
      return <SafetyBlock noun={block.noun} title={block.title} tips={block.tips} reportModel={block.reportModel} listingId={id} redirectPath={route} />
  }
})
