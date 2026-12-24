import React from 'react'
import type { Rental } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { ValueGrid } from '../parts/ValueGrid'

export function RentalBlock({ rental }: { rental: Rental }) {
  const { rates, terms } = rental
  return (
    <BlockCard testID="detail-rental" title="تفاصيل الإيجار">
      {rates.length > 0 ? <ValueGrid items={rates} isStrong /> : null}
      {terms.length > 0 ? <ValueGrid items={terms} /> : null}
    </BlockCard>
  )
}
