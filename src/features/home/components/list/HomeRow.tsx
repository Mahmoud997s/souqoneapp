import React, { createContext, useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { MoreAdsError, MoreAdsLoading } from '../../../../components/states/MoreAds'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'
import type { HomeRow as HomeRowData } from '../../utils/buildHomeRows'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'
import { BlockTitle } from '../blocks/BlockTitle'
import { BrandsBlock } from '../blocks/BrandsBlock'
import { ListingStrip } from '../blocks/ListingStrip'
import { OperatorsBlock } from '../blocks/OperatorsBlock'
import { FeedFilters } from './FeedFilters'
import { OwnListingBanner } from './OwnListingBanner'
import { WideCardRow } from './WideCardRow'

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

const openSearch = () => router.push('/(tabs)/search')

/** "إعلانات لك" and its filters. */
function FiltersRow() {
  const { section, onSelectSection } = useContext(HomeRowContext)
  return (
    <View style={s.filters} testID="home-filters">
      <View style={s.feedTitle}>
        <BlockTitle title={HOME_FEED_TEXTS.feed} onSeeAll={openSearch} />
      </View>
      <FeedFilters selected={section} onSelect={onSelectSection} />
    </View>
  )
}

function GapRow() {
  const { isGapError, retryGap } = useContext(HomeRowContext)
  const { moreError, retry, loadingMore } = HOME_FEED_TEXTS
  if (isGapError) return <MoreAdsError testID="home-feed-gap-error" notice={moreError} retryLabel={retry} onRetry={retryGap} />
  return <MoreAdsLoading testID="home-feed-gap" label={loadingMore} />
}

/** Draws one row of the home's list, by its type. */
export function renderHomeRow({ item }: { item: HomeRowData }) {
  switch (item.type) {
    case 'own':
      return <OwnListingBanner listing={item.listing} />
    case 'strip':
      return <ListingStrip row={item} />
    case 'brands':
      return <BrandsBlock row={item} />
    case 'operators':
      return <OperatorsBlock row={item} />
    case 'filters':
      return <FiltersRow />
    case 'large':
    case 'operator':
      return <WideCardRow row={item} />
    case 'gap':
      return <GapRow />
  }
}

const s = StyleSheet.create({
  filters: { paddingBottom: HOME.filters.after },
  feedTitle: { marginBottom: HOME.feed.titleAfter },
})
