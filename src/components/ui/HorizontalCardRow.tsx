import React, { useCallback, useMemo, useRef } from 'react'
import {
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
} from 'react-native'
import { FlashList, type FlashListRef } from '@shopify/flash-list'
import { Spacing } from '../../constants/spacing'
import { useRowStart } from './useRowStart'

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

/** Between two cards of a row that swipes. */
export const ROW_CARD_GAP = 12

const SIDES = { paddingHorizontal: Spacing.space4 }
/** The little room under the cards is for their soft shadow. */
const PLAIN_ROW = { row: undefined, content: { ...SIDES, paddingBottom: Spacing.space1 } }

/**
 * The phone would move a row to keep the card on the screen in its place when the row's width changes.
 * It measures from the left, and an Arabic row starts on the right, so it would leave its own start.
 */
const STAYS_PUT = { disabled: true }

const rowWithRoom = ({ top, bottom }: { top: number; bottom: number }) => ({
  row: { marginTop: -top, marginBottom: -bottom },
  content: { ...SIDES, paddingTop: top, paddingBottom: bottom },
})

/** `useRowStart` for this list: a new first card is a new row. */
function useCardRowStart<T>(
  list: React.RefObject<FlashListRef<T> | null>,
  firstCard: string | undefined,
  onSwipe: ScrollViewProps['onScrollBeginDrag'],
) {
  const goTo = useCallback((x: number) => {
    // The list's types give the component here. What stands there is one of it, on the screen.
    const row = list.current?.getNativeScrollRef() as ScrollViewInstance | null | undefined
    row?.scrollTo({ x, animated: false })
  }, [list])
  const { onScrollBeginDrag: noteSwipe, ...start } = useRowStart(goTo, firstCard)
  const onScrollBeginDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      noteSwipe()
      onSwipe?.(event)
    },
    [noteSwipe, onSwipe],
  )
  return { ...start, onScrollBeginDrag }
}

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
  // The list lays a card and the gap after it side by side, where `flexGrow` takes width: the card would be as
  // wide as the row, the row wider for it, and so on without end. In a column of its own a card grows in height.
  const renderItem = useCallback(
    ({ item, index }: { item: T; index: number }) => <View>{renderCard(item, index)}</View>,
    [renderCard],
  )
  const CardGap = useCallback(() => <View style={{ width: gap }} />, [gap])
  const look = useMemo(() => (shadowRoom ? rowWithRoom(shadowRoom) : PLAIN_ROW), [shadowRoom])
  const list = useRef<FlashListRef<T>>(null)
  const start = useCardRowStart(list, data.length > 0 ? keyOf(data[0]) : undefined, scrollHandlers?.onScrollBeginDrag)
  return (
    <FlashList
      ref={list}
      testID="card-row"
      horizontal
      data={data}
      renderItem={renderItem}
      keyExtractor={keyOf}
      ItemSeparatorComponent={CardGap}
      showsHorizontalScrollIndicator={false}
      style={look.row}
      contentContainerStyle={look.content}
      maintainVisibleContentPosition={STAYS_PUT}
      snapToInterval={snapStep}
      decelerationRate={snapStep ? 'fast' : undefined}
      {...scrollHandlers}
      {...start}
    />
  )
}
