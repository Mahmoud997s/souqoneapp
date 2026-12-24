import React from 'react'
import { SECTION_NAMES } from '../../../constants/sectionNames'
import { GlassSegmentedTabs } from '../../ui/GlassSegmentedTabs'
import { type GlassSupport } from '../../navigation/glassSupport'
import { PublicProfileCounts } from '../../../types/profile.types'
import { PublicProfileListingVertical } from '../../../hooks/public-profile/publicProfileKeys'

interface TabConfig {
  key: PublicProfileListingVertical
  label: string
  countKey: keyof Pick<PublicProfileCounts, 'listings' | 'busListings' | 'equipmentListings' | 'spareParts' | 'carServices'>
}

const TABS: TabConfig[] = [
  { key: 'car', label: SECTION_NAMES.cars, countKey: 'listings' },
  { key: 'bus', label: SECTION_NAMES.buses, countKey: 'busListings' },
  { key: 'equipment', label: SECTION_NAMES.equipment, countKey: 'equipmentListings' },
  { key: 'part', label: SECTION_NAMES.parts, countKey: 'spareParts' },
  { key: 'service', label: SECTION_NAMES.services, countKey: 'carServices' },
]

export interface PublicProfileTabsProps {
  counts: PublicProfileCounts
  selected: PublicProfileListingVertical
  onSelect: (vertical: PublicProfileListingVertical) => void
  support?: GlassSupport
}

export function PublicProfileTabs({ counts, selected, onSelect, support }: PublicProfileTabsProps) {
  return (
    <GlassSegmentedTabs
      testID="public-profile-tabs"
      surfaceTestID="public-profile-tabs-surface"
      rowTestID="public-profile-tabs-row"
      tabs={TABS.map((t) => ({ key: t.key, label: t.label, count: counts[t.countKey] }))}
      selectedKey={selected}
      onSelect={(key) => onSelect(key as PublicProfileListingVertical)}
      support={support}
      labelFontSize={11}
      countFontSize={11}
      minimumFontScale={0.85}
    />
  )
}
