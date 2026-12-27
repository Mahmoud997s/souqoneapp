import React from 'react'
import { StyleSheet, View } from 'react-native'
import { CardSkeleton } from '../../../../components/cards/CardSkeleton'
import { OperatorCardSkeleton } from '../../../../components/cards/OperatorCardSkeleton'
import { LARGE_CARD_GAP } from '../../../../components/cards/largeCardLayout'
import { Shine } from '../../../../components/states/Shine'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import type { BrowseSection } from '../../model/section'

/** Enough to fill the screen. */
const ADS = [1, 2]
const PEOPLE = [1, 2, 3, 4]

/** The ads while they come. */
export function BrowseSkeleton({ hasPeople = false }: Pick<BrowseSection, 'hasPeople'>) {
  return (
    <Shine>
      <View style={s.cards} testID="browse-skeleton" accessible accessibilityLabel={T.loading}>
        {hasPeople ? PEOPLE.map((card) => <OperatorCardSkeleton key={card} />) : ADS.map((card) => <CardSkeleton key={card} />)}
      </View>
    </Shine>
  )
}

const s = StyleSheet.create({ cards: { gap: LARGE_CARD_GAP, paddingHorizontal: BROWSE.side } })
