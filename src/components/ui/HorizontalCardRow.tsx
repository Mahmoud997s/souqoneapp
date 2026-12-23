import React, { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { Spacing } from '../../constants/spacing'

interface HorizontalCardRowProps<T> {
  data: readonly T[]
  keyOf: (item: T) => string
  /**
   * Draws one card. Keep it the same function between draws, so the cards on the screen are not
   * drawn again. Give the card no `key`: a key builds a new card where the row would reuse one.
   */
  renderCard: (item: T) => React.ReactElement
}

/** Between two cards of a row that swipes (his drawing). */
export const ROW_CARD_GAP = 12

function CardGap() {
  return <View style={s.gap} />
}

/**
 * One row of cards that swipes sideways. Only the cards near the screen are drawn, and a card
 * swiped away is reused for the next one instead of being drawn from nothing.
 */
export function HorizontalCardRow<T>({ data, keyOf, renderCard }: HorizontalCardRowProps<T>) {
  const renderItem = useCallback(({ item }: { item: T }) => renderCard(item), [renderCard])
  return (
    <FlashList
      testID="card-row"
      horizontal
      data={data}
      renderItem={renderItem}
      keyExtractor={keyOf}
      ItemSeparatorComponent={CardGap}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.content}
    />
  )
}

const s = StyleSheet.create({
  gap: {
    width: ROW_CARD_GAP,
  },
  // The room under the cards is for their shadow.
  content: {
    paddingHorizontal: Spacing.space4,
    paddingBottom: Spacing.space1,
  },
})
