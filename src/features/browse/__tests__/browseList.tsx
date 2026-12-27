import React, { useImperativeHandle } from 'react'
import { ScrollView, View, type NativeScrollEvent } from 'react-native'
import { act, fireEvent, screen } from '@testing-library/react-native'
import type { FlashListProps } from '@shopify/flash-list'
import type { UnifiedCardItem } from '../../../types/unified-card.types'

type ListProps = FlashListProps<UnifiedCardItem> & { ref?: React.Ref<object> }

/** What the page gave its list last, and where it asked it to scroll. */
export const listSpy: { props: ListProps; scrollToOffset: jest.Mock } = {
  props: { data: [], renderItem: () => null },
  scrollToOffset: jest.fn(),
}

const partOf = (part: ListProps['ListHeaderComponent']) => React.isValidElement(part) && part

/** A list that draws all of its rows, plainly. */
export function flashListOfViews() {
  function FlashList({ ref, ...props }: ListProps) {
    listSpy.props = props
    useImperativeHandle(ref, () => ({ scrollToOffset: listSpy.scrollToOffset }))
    const { data, renderItem, keyExtractor, onScroll, testID, showsVerticalScrollIndicator } = props
    return (
      <ScrollView testID={testID} onScroll={onScroll} showsVerticalScrollIndicator={showsVerticalScrollIndicator}>
        {partOf(props.ListHeaderComponent)}
        {data?.length === 0 && partOf(props.ListEmptyComponent)}
        {data?.map((item, index) => (
          <View key={keyExtractor?.(item, index)}>{renderItem?.({ item, index, target: 'Cell' })}</View>
        ))}
        {partOf(props.ListFooterComponent)}
      </ScrollView>
    )
  }
  return { FlashList }
}

/** The list asks for more when the reader is near its end. */
export const reachEnd = () => act(async () => listSpy.props.onEndReached?.())

export const pullToRefresh = () => act(async () => listSpy.props.refreshControl?.props.onRefresh?.())

type Phase = 'beginDrag' | 'endDrag' | 'momentumBegin' | 'momentumEnd'

/** A scroll to this height, or one of its moments there. */
export const scrollTo = (y: number, phase?: Phase) => {
  const nativeEvent: Partial<NativeScrollEvent> & { phase?: Phase } = {
    contentOffset: { x: 0, y },
    layoutMeasurement: { width: 390, height: 700 },
    contentSize: { width: 390, height: 9000 },
    phase,
  }
  return fireEvent.scroll(screen.getByTestId('browse-list'), { nativeEvent })
}

/** The page is measured as the phone measures it: the circles under the first lines, the count under the pictures. */
export async function measureTop({ circlesTop, resultsTop }: { circlesTop: number; resultsTop: number }) {
  const layout = (y: number, height: number) => ({ nativeEvent: { layout: { x: 0, y, width: 390, height } } })
  await fireEvent(screen.getByTestId('browse-head'), 'layout', layout(0, circlesTop))
  await fireEvent(screen.getByTestId('browse-results'), 'layout', layout(resultsTop, 44))
}
