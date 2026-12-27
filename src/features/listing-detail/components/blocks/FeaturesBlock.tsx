import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import type { FeatureList } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { TextButton } from '../parts/TextButton'
import { countAr } from '../../../../utils/countAr'

const SHOWN_FIRST = 8

export function FeaturesBlock({ features: { title, unit, items } }: { features: FeatureList }) {
  const [isOpen, setIsOpen] = useState(false)
  const hidden = items.length - SHOWN_FIRST
  return (
    <BlockCard testID="detail-features" title={title} aside={unit ? countAr(items.length, unit) : undefined}>
      <View style={s.chips}>
        {(isOpen ? items : items.slice(0, SHOWN_FIRST)).map((label) => (
          <Chip key={label} label={label} icon="checkmark" />
        ))}
        {hidden > 0 ? (
          <TextButton
            testID="btn-toggle-features"
            label={isOpen ? 'عرض أقل' : `+${hidden} المزيد`}
            onPress={() => setIsOpen((open) => !open)}
          />
        ) : null}
      </View>
    </BlockCard>
  )
}

const s = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 } })
