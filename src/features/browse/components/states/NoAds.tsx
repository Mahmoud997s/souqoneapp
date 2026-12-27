import React from 'react'
import type { BrowseActions } from '../../hooks/useBrowseState'
import type { BrowseListState } from '../../hooks/useBrowseList'
import type { BrowseSection } from '../../model/section'
import { NoMatches, SectionEmpty } from './BrowseEmpty'
import { BrowseError } from './BrowseError'
import { BrowseSkeleton } from './BrowseSkeleton'

interface NoAdsProps extends Pick<BrowseListState, 'errorKind' | 'total'> {
  section: BrowseSection
  isSectionEmpty: boolean
  /** What was searched for. */
  text: string
  hasFilters: boolean
  actions: BrowseActions
  onRetry: () => void
  onRefresh: () => void
}

/** What stands in the ads' place: why they did not come, their places while they come, or that there are none. */
export function NoAds({ errorKind, total, section, isSectionEmpty, text, hasFilters, actions, onRetry, onRefresh }: NoAdsProps) {
  if (errorKind) return <BrowseError kind={errorKind} onRetry={onRetry} />
  if (total === null) return <BrowseSkeleton hasPeople={section.hasPeople} />
  if (isSectionEmpty) return <SectionEmpty section={section} onAdd={section.addListing} onRefresh={onRefresh} />
  return (
    <NoMatches
      title={section.emptyTitle}
      text={text}
      hasFilters={hasFilters}
      onClearFilters={actions.clearFilters}
      onClearText={() => actions.setText('')}
    />
  )
}
