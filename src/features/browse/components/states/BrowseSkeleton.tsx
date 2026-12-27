import React from 'react'
import { StyleSheet, View } from 'react-native'
import { CardSkeleton } from '../../../../components/cards/CardSkeleton'
import { LARGE_CARD_GAP } from '../../../../components/cards/largeCardLayout'
import { Shine } from '../../../../components/states/Shine'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'

/** Enough to fill the screen. */
const CARDS = [1, 2]

/** The ads while they come. */
export function BrowseSkeleton() {
  return (
    <Shine>
      <View style={s.cards} testID="browse-skeleton" accessible accessibilityLabel={T.loading}>
        {CARDS.map((card) => (
          <CardSkeleton key={card} />
        ))}
      </View>
    </Shine>
  )
}

const s = StyleSheet.create({ cards: { gap: LARGE_CARD_GAP, paddingHorizontal: BROWSE.side } })
