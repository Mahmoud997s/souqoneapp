import React, { createContext, useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'
import type { HomeRow as HomeRowData } from '../../utils/buildHomeRows'
import { HomeFeedLoadingBox, HomeFeedRetryBox } from '../HomeFeedFooter'
import { HomeLargeRow, HomeOperatorRow, HomeOperatorsRow, HomeOwnRow, HomePairRow, HomeStripRow } from '../rows/HomeFeedRows'
import { FeedFilters } from './FeedFilters'

interface HomeRowState {
  section: HomeFeedSection
  onSelectSection: (section: HomeFeedSection) => void
  /** The pages let go above the ones in memory failed to load back. */
  isGapError: boolean
  retryGap: () => void
}

/** What a row shows beside its own data. Only the rows that read it are drawn again when it changes. */
export const HomeRowContext = createContext<HomeRowState>({
  section: 'all',
  onSelectSection: () => {},
  isGapError: false,
  retryGap: () => {},
})

function FiltersRow() {
  const { section, onSelectSection } = useContext(HomeRowContext)
  return (
    <View style={s.filters} testID="home-filters">
      <FeedFilters selected={section} onSelect={onSelectSection} />
    </View>
  )
}

function GapRow() {
  const { isGapError, retryGap } = useContext(HomeRowContext)
  if (isGapError) return <HomeFeedRetryBox testID="home-feed-gap-error" onRetry={retryGap} />
  return <HomeFeedLoadingBox testID="home-feed-gap" />
}

/** Draws one row of the home's list, by its type. */
export function renderHomeRow({ item }: { item: HomeRowData }) {
  switch (item.type) {
    case 'own':
      return <HomeOwnRow row={item} />
    case 'large':
      return <HomeLargeRow row={item} />
    case 'operator':
      return <HomeOperatorRow row={item} />
    case 'operators':
      return <HomeOperatorsRow row={item} />
    case 'pair':
      return <HomePairRow row={item} />
    case 'strip':
      return <HomeStripRow row={item} />
    case 'filters':
      return <FiltersRow />
    case 'gap':
      return <GapRow />
    default:
      return null
  }
}

const s = StyleSheet.create({
  filters: { paddingBottom: HOME.filters.after },
})
