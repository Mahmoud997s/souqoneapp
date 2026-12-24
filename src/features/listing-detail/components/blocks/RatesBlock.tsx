import React from 'react'
import type { Rates } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { RateTiles } from '../parts/RateTiles'

/** What the operator asks for their work. */
export function RatesBlock({ rates: { rates, isNegotiable } }: { rates: Rates }) {
  return (
    <BlockCard testID="detail-rates" title="الأجور" aside={isNegotiable ? <Chip label="قابل للتفاوض" /> : null}>
      <RateTiles rates={rates} />
    </BlockCard>
  )
}
