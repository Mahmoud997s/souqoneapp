import React, { useState } from 'react'
import type { LabelValue } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { TextButton } from '../parts/TextButton'
import { ValueGrid } from '../parts/ValueGrid'

const SHOWN_FIRST = 6

export function SpecsBlock({ title, items }: { title: string; items: readonly LabelValue[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const count = `${items.length} ${items.length > 10 ? 'تفصيلة' : 'تفاصيل'}`
  return (
    <BlockCard testID="detail-specs" title={title} aside={count}>
      <ValueGrid items={isOpen ? items : items.slice(0, SHOWN_FIRST)} />
      {items.length > SHOWN_FIRST ? (
        <TextButton
          testID="btn-toggle-specs"
          isWide
          label={isOpen ? 'عرض مواصفات أقل' : `عرض كل المواصفات (${items.length})`}
          icon={isOpen ? 'chevron-up' : 'chevron-down'}
          onPress={() => setIsOpen((open) => !open)}
        />
      ) : null}
    </BlockCard>
  )
}
