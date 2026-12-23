import React from 'react'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { FeedFilters } from './FeedFilters'
import { StickyBar, type StickyBarProps } from './StickyBar'

interface StickyFiltersBarProps extends StickyBarProps {
  selected: HomeFeedSection
  onSelect: (section: HomeFeedSection) => void
}

/** The feed's filters at the top of the screen, once their own row has passed under it. */
export const StickyFiltersBar = React.memo(function StickyFiltersBar({ isShown, selected, onSelect }: StickyFiltersBarProps) {
  return (
    <StickyBar isShown={isShown} testID="home-sticky-filters">
      <FeedFilters selected={selected} onSelect={onSelect} />
    </StickyBar>
  )
})
