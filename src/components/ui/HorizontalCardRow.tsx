import React, { useCallback, useMemo } from 'react'
import { View, type ScrollViewProps } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { Spacing } from '../../constants/spacing'

interface HorizontalCardRowProps<T> {
  data: readonly T[]
  keyOf: (item: T) => string
  /**
   * Draws one card. Keep it the same function between draws, so the cards on the screen are not
   * drawn again. Give the card no `key`: a key builds a new card where the row would reuse one.
   */
  renderCard: (item: T, index: number) => React.ReactElement
  gap?: number
  /** Room inside the row for a wide shadow. It takes no room on the page. */
  shadowRoom?: { top: number; bottom: number }
  /** From one card's start to the next: the row stops with a card at its start. */
  snapStep?: number
  scrollHandlers?: Pick<
    ScrollViewProps,
    'onScrollBeginDrag' | 'onScrollEndDrag' | 'onMomentumScrollBegin' | 'onMomentumScrollEnd'
  >
}

/** Between two cards of a row that swipes (his drawing). */
export const ROW_CARD_GAP = 12

const SIDES = { paddingHorizontal: Spacing.space4 }
/** The little room under the cards is for their soft shadow. */
const PLAIN_ROW = { row: undefined, content: { ...SIDES, paddingBottom: Spacing.space1 } }

const rowWithRoom = ({ top, bottom }: { top: number; bottom: number }) => ({
  row: { marginTop: -top, marginBottom: -bottom },
  content: { ...SIDES, paddingTop: top, paddingBottom: bottom },
})

/**
 * One row of cards that swipes sideways. Only the cards near the screen are drawn, and a card
 * swiped away is reused for the next one instead of being drawn from nothing.
 */
export function HorizontalCardRow<T>({
  data,
  keyOf,
  renderCard,
  gap = ROW_CARD_GAP,
  shadowRoom,
  snapStep,
  scrollHandlers,
}: HorizontalCardRowProps<T>) {
  const renderItem = useCallback(({ item, index }: { item: T; index: number }) => renderCard(item, index), [renderCard])
  const CardGap = useCallback(() => <View style={{ width: gap }} />, [gap])
  const look = useMemo(() => (shadowRoom ? rowWithRoom(shadowRoom) : PLAIN_ROW), [shadowRoom])
  return (
    <FlashList
      testID="card-row"
      horizontal
      data={data}
      renderItem={renderItem}
      keyExtractor={keyOf}
      ItemSeparatorComponent={CardGap}
      showsHorizontalScrollIndicator={false}
      style={look.row}
      contentContainerStyle={look.content}
      snapToInterval={snapStep}
      decelerationRate={snapStep ? 'fast' : undefined}
      {...scrollHandlers}
    />
  )
}
