import React, { useCallback, useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { HorizontalCardRow } from '../../../../components/ui/HorizontalCardRow'
import type { HomeFeedListing } from '../../api/homeFeedTypes'
import type { ImpressionEntry } from '../../events/homeImpressions'
import { useSliderImpressions } from '../../events/useSliderImpressions'

interface ModuleRowProps {
  /** The row's key in the list, for its impressions. */
  rowKey: string
  listings: readonly HomeFeedListing[]
  /** Keep it the same function between draws, so the cards on the screen are not drawn again. */
  renderCard: (listing: HomeFeedListing) => React.ReactElement
  gap: number
  shadowRoom?: { top: number; bottom: number }
  snapStep?: number
}

const keyOf = ({ key }: HomeFeedListing) => key

/** The listings of one part of the home in a row that swipes. It reports which of them were seen. */
export function ModuleRow({ rowKey, listings, renderCard, ...row }: ModuleRowProps) {
  // A part's cards are counted inside it: the feed's places start after the parts (contract section 7).
  const impressions = useMemo<ImpressionEntry[]>(
    () => listings.map(({ entityType, id }, position) => ({ entityType, id, position, source: 'home_strip' })),
    [listings],
  )
  const { cardRef, scrollHandlers } = useSliderImpressions(rowKey, impressions)
  const renderSeenCard = useCallback(
    (listing: HomeFeedListing, index: number) => (
      <View ref={cardRef(index)} collapsable={false} style={s.card}>
        {renderCard(listing)}
      </View>
    ),
    [cardRef, renderCard],
  )
  return <HorizontalCardRow data={listings} keyOf={keyOf} renderCard={renderSeenCard} scrollHandlers={scrollHandlers} {...row} />
}

const s = StyleSheet.create({
  // Every card of a row is as tall as its tallest.
  card: { flexGrow: 1 },
})
