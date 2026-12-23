import React from 'react'
import { StyleSheet, View } from 'react-native'
import { CardSkeleton } from '../../../../components/cards/CardSkeleton'
import { OperatorCardSkeleton } from '../../../../components/cards/OperatorCardSkeleton'
import { SkeletonPulse } from '../../../../components/ui/SkeletonPulse'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { HOME } from '../../homeTokens'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'

/** Enough of each to fill the screen. */
const ADS = [1, 2]
const OPERATORS = [1, 2, 3, 4]

/** A section's ads while they come, under the filters: the shape of the feed's first rows. */
export function FeedSkeleton({ section }: { section: HomeFeedSection }) {
  return (
    <SkeletonPulse>
      <View testID="home-section-skeleton" style={s.rows} accessible accessibilityLabel={HOME_FEED_TEXTS.loading}>
        {section === 'operators'
          ? OPERATORS.map((operator) => <OperatorCardSkeleton key={operator} />)
          : ADS.map((ad) => <CardSkeleton key={ad} />)}
      </View>
    </SkeletonPulse>
  )
}

const s = StyleSheet.create({
  rows: { gap: HOME.feed.rowGap, paddingHorizontal: HOME.side },
})
