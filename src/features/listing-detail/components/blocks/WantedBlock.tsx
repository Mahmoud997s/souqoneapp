import React from 'react'
import type { LabelValue } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { ValueRows } from '../parts/ValueRows'

export function WantedBlock({ rows }: { rows: readonly LabelValue[] }) {
  return (
    <BlockCard testID="detail-wanted" title="تفاصيل الطلب">
      <ValueRows items={rows} />
    </BlockCard>
  )
}
