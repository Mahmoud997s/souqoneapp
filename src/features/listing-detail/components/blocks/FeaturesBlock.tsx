import React, { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { TextButton } from '../parts/TextButton'

const SHOWN_FIRST = 8

export function FeaturesBlock({ features }: { features: readonly string[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const hidden = features.length - SHOWN_FIRST
  return (
    <BlockCard testID="detail-features" title="الميزات الإضافية" aside={`${features.length} ميزة`}>
      <View style={s.chips}>
        {(isOpen ? features : features.slice(0, SHOWN_FIRST)).map((label) => (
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
