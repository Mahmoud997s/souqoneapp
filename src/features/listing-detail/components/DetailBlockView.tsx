import React from 'react'
import type { DetailBlock } from '../model/detailPage.types'
import { ModerationHiddenBanner } from '../../../components/moderation/ModerationHiddenBanner'
import { DescriptionBlock } from './blocks/DescriptionBlock'
import { FactsBlock } from './blocks/FactsBlock'
import { FeaturesBlock } from './blocks/FeaturesBlock'
import { LocationBlock } from './blocks/LocationBlock'
import { NoticeBlock, OwnerStripBlock } from './blocks/NoticeBlocks'
import { RatingBlock } from './blocks/RatingBlock'
import { RentalBlock } from './blocks/RentalBlock'
import { SafetyBlock } from './blocks/SafetyBlock'
import { SellerBlock, type PhoneReveal } from './blocks/SellerBlock'
import { SimilarBlock } from './blocks/SimilarBlock'
import { SpecsBlock } from './blocks/SpecsBlock'
import { SummaryBlock } from './blocks/SummaryBlock'

export interface DetailBlockViewProps {
  block: DetailBlock
  id: string
  route: string
  /** Only the seller's card is given it, so no other card is drawn again when a number is read. */
  phone: PhoneReveal | null
}

/** Draws one card of the page. A card is drawn again only when what it says changes. */
export const DetailBlockView = React.memo(function DetailBlockView({ block, id, route, phone }: DetailBlockViewProps) {
  switch (block.kind) {
    case 'notice':
      return <NoticeBlock notice={block.notice} />
    case 'hidden':
      return <ModerationHiddenBanner hiddenByModeration moderationReason={block.reason} />
    case 'ownerStrip':
      return <OwnerStripBlock />
    case 'summary':
      return <SummaryBlock summary={block.summary} />
    case 'facts':
      return <FactsBlock facts={block.facts} />
    case 'description':
      return <DescriptionBlock text={block.text} />
    case 'specs':
      return <SpecsBlock items={block.items} />
    case 'rental':
      return <RentalBlock rental={block.rental} />
    case 'features':
      return <FeaturesBlock features={block.features} />
    case 'location':
      return <LocationBlock place={block.place} />
    case 'seller':
      return <SellerBlock seller={block.seller} phone={phone} />
    case 'rating':
      return <RatingBlock sellerId={block.sellerId} canRate={block.canRate} />
    case 'similar':
      return <SimilarBlock section={block.section} id={id} browseRoute={block.browseRoute} />
    case 'safety':
      return <SafetyBlock title={block.title} tips={block.tips} reportModel={block.reportModel} listingId={id} redirectPath={route} />
  }
})
