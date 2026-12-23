import React from 'react'
import type { CardSize } from '../cardSize'
import type { ListingCardModel } from '../model/cardModel'
import { LargeCardFacts } from './LargeCardFacts'
import { RowCardFacts } from './RowCardFacts'
import { SmallCardFacts } from './SmallCardFacts'

interface CardFactsProps {
  size: CardSize
  model: ListingCardModel
  /** How long ago the listing was posted, or '' when unknown. Only a large card has room for it. */
  timeLabel: string
}

/** What the card says under the photo, as much as its size has room for. */
export function CardFacts({ size, model, timeLabel }: CardFactsProps) {
  switch (size) {
    case 'large':
      return <LargeCardFacts model={model} timeLabel={timeLabel} />
    case 'row':
    case 'featured':
      return <RowCardFacts model={model} />
    case 'small':
      return <SmallCardFacts model={model} />
  }
}
