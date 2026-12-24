import React, { useImperativeHandle, useLayoutEffect, useState } from 'react'
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type ViewProps } from 'react-native'
import { act, fireEvent, type screen } from '@testing-library/react-native'
import type { FlashListProps } from '@shopify/flash-list'
import type { HomeRow } from '../utils/buildHomeRows'

/** Every row of the stand-in list is this tall, on a window 1000 tall. */
const ROW_HEIGHT = 200
const WINDOW = { width: 400, height: 1000 }

type ListProps = FlashListProps<HomeRow>
type Scrolled = NativeScrollEvent & { phase?: keyof typeof PHASES }

/** What the home gave its list last, how long the page under its top was in each draw, and where it was asked to scroll. */
export const listSpy: { props: ListProps; drawnLengths: number[]; scrollToOffset: jest.Mock } = {
  props: { data: [], renderItem: () => null },
  drawnLengths: [],
  scrollToOffset: jest.fn(),
}

const PHASES = {
  beginDrag: 'onBeginDrag',
  endDrag: 'onEndDrag',
  momentumBegin: 'onMomentumBegin',
  momentumEnd: 'onMomentumEnd',
} as const

type ScrollHandler = (event: NativeScrollEvent) => void
type ScrollHandlers = Partial<Record<(typeof PHASES)[keyof typeof PHASES] | 'onScroll', ScrollHandler>>

/**
 * Reanimated with its values and reactions on the test's own thread. The scroll handler runs
 * straight on the test's scroll events; their `phase` picks the drag and momentum callbacks.
 */
export function reanimatedOnTestEvents() {
  const base = jest.requireActual('react-native-reanimated/mock')
  return {
    ...base,
    // The library's mock makes a new value on every render; the phone keeps one, and reads a derived one live.
    useSharedValue: (initial: unknown) => useState(() => base.useSharedValue(initial))[0],
    useDerivedValue: (read: () => unknown) => ({
      get value() {
        return read()
      },
    }),
    // On the phone a reaction runs when a value it reads changes; here, each time the page is drawn.
    useAnimatedReaction: (read: () => unknown, react: (now: unknown, before: unknown) => void) => react(read(), null),
    useReducedMotion: jest.fn(() => false),
    useAnimatedScrollHandler:
      (given: ScrollHandlers | ScrollHandler) =>
      ({ nativeEvent }: { nativeEvent: Scrolled }) => {
        const handlers = typeof given === 'function' ? { onScroll: given } : given
        handlers[nativeEvent.phase ? PHASES[nativeEvent.phase] : 'onScroll']?.(nativeEvent)
      },
  }
}

/** The rows, the room the home asked for in its footer, and the space under it. */
function lengthUnderTop(props: ListProps): number {
  const footer = props.ListFooterComponent
  const room = React.isValidElement<ViewProps>(footer) ? Number(StyleSheet.flatten(footer.props.style)?.minHeight) : 0
  const under = Number(StyleSheet.flatten(props.contentContainerStyle)?.paddingBottom)
  return (props.data?.length ?? 0) * ROW_HEIGHT + room + under
}

/** A list that draws all of its rows, plainly, and tells `listSpy` about the page's own one. */
export function flashListOfViews() {
  function FlashList({ ref, ...props }: ListProps & { ref?: React.Ref<object> }) {
    useImperativeHandle(ref, () => ({
      scrollToOffset: listSpy.scrollToOffset,
      getWindowSize: () => WINDOW,
      getAbsoluteLastScrollOffset: () => 0,
      getFirstItemOffset: () => 0,
      computeVisibleIndices: () => ({ startIndex: 0, endIndex: (listSpy.props.data?.length ?? 1) - 1 }),
      getLayout: (index: number) => (index < 0 ? undefined : { x: 0, y: index * ROW_HEIGHT, width: WINDOW.width, height: ROW_HEIGHT }),
    }))
    // The real list calls this once its rows are laid out.
    useLayoutEffect(() => props.onCommitLayoutEffect?.())
    // The rows that swipe are lists too.
    if (props.ListHeaderComponent) listSpy.props = props
    useLayoutEffect(() => {
      if (props.ListHeaderComponent) listSpy.drawnLengths.push(lengthUnderTop(props))
    })
    const { data, renderItem, ListHeaderComponent, ListFooterComponent, onScroll, horizontal } = props
    const { showsVerticalScrollIndicator, showsHorizontalScrollIndicator } = props
    return (
      <ScrollView
        testID="flash-list"
        onScroll={onScroll}
        horizontal={horizontal ?? false}
        showsVerticalScrollIndicator={showsVerticalScrollIndicator}
        showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
      >
        {React.isValidElement(ListHeaderComponent) && ListHeaderComponent}
        {data?.map((item, index) => <View key={item.key}>{renderItem?.({ item, index, target: 'Cell' })}</View>)}
        {React.isValidElement(ListFooterComponent) && ListFooterComponent}
      </ScrollView>
    )
  }
  return { FlashList }
}

/** The rows of the page, in order. */
export const pageRows = () => listSpy.props.data ?? []

/** The list asks for more when the reader is near its end. */
export const reachEnd = () => act(async () => listSpy.props.onEndReached?.())

export const pullToRefresh = () => act(async () => listSpy.props.refreshControl?.props.onRefresh?.())

export const scrollTo = (list: ReturnType<typeof screen.getByTestId>, y: number) =>
  fireEvent.scroll(list, {
    nativeEvent: { contentOffset: { y }, layoutMeasurement: { height: 400 }, contentSize: { height: 5000 } },
  })
