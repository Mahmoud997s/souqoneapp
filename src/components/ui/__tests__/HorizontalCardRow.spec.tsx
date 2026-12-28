import React, { Children, isValidElement } from 'react'
import { I18nManager, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { HorizontalCardRow, ROW_CARD_GAP } from '../HorizontalCardRow'

const CARD_WIDTH = 218
const STEP = CARD_WIDTH + ROW_CARD_GAP

/** The width each cell was last measured at, by its place in the row. */
const mockMeasured = new Map<number, number>()

interface MockCell {
  props: { index: number; children: React.ReactNode }
}

const mockStyleOf = (node: React.ReactNode) =>
  isValidElement<{ style?: StyleProp<ViewStyle> }>(node) ? StyleSheet.flatten(node.props.style) ?? {} : {}

/** As wide as it says, or as what stands in it. */
const mockWidthOf = (node: React.ReactNode): number => {
  const { width } = mockStyleOf(node)
  if (typeof width === 'number') return width
  if (!isValidElement<{ children?: React.ReactNode }>(node)) return 0
  return Math.max(0, ...Children.toArray(node.props.children).map(mockWidthOf))
}

/** What the phone answers: a cell is as wide as its card and gap, but one whose card grows takes the whole row. */
const mockMeasure = ({ props: { index, children } }: MockCell) => {
  const [card, gap] = Children.toArray(children)
  const own = mockWidthOf(card) + (gap ? ROW_CARD_GAP : 0)
  const row = [...mockMeasured.values()].reduce((sum, width) => sum + width, 0)
  const width = mockStyleOf(card).flexGrow ? Math.max(own, row) : own
  mockMeasured.set(index, width)
  return { x: 0, y: 0, width, height: 260 }
}

// No phone lays the row out here, so the real list is told what a phone would have measured.
jest.mock('@shopify/flash-list/dist/recyclerview/utils/measureLayout', () => ({
  ...jest.requireActual<object>('@shopify/flash-list/dist/recyclerview/utils/measureLayout'),
  measureParentSize: () => ({ width: 430, height: 264 }),
  measureFirstChildLayout: () => ({ x: 16, y: 0, width: 0, height: 0 }),
  measureItemLayout: (cell: MockCell) => mockMeasure(cell),
}))

/** As the cards of the home and of my listings: as wide as the drawing, and as tall as the tallest beside it. */
const growingCard = (id: string) => <View testID={id} style={{ width: CARD_WIDTH, flexGrow: 1 }} />

const row = (ids: string[], onScrollBeginDrag?: () => void) => (
  <HorizontalCardRow data={ids} keyOf={(id) => id} renderCard={growingCard} scrollHandlers={{ onScrollBeginDrag }} />
)

/** Where a card stands in its row. */
const startOf = (id: string) => {
  let node = screen.getByTestId(id).parent
  while (node && StyleSheet.flatten(node.props.style)?.position !== 'absolute') node = node.parent
  return StyleSheet.flatten(node?.props.style)?.left
}

describe('HorizontalCardRow', () => {
  beforeEach(() => mockMeasured.clear())

  // The first trial of the new home on a phone (Dec 23): its rows came and went without end.
  it('keeps cards that grow one step apart, and draws all that are near the screen', async () => {
    await render(row(['one', 'two', 'three']))
    expect(await screen.findByTestId('three')).toBeTruthy()
    expect(['one', 'two', 'three'].map(startOf)).toEqual([0, STEP, 2 * STEP])
  })

  it('never has the phone move the row to hold a card in its place', async () => {
    await render(row(['one']))
    expect(screen.getByTestId('card-row').props.maintainVisibleContentPosition).toBeUndefined()
  })

  describe('its place, in Arabic', () => {
    const START = { x: 600, animated: false }
    let scrollTo: jest.SpyInstance

    /** A row of three that a finger has moved, in a room of 400 with 1000 to show. */
    async function openAndSwipe(onSwipe?: () => void) {
      jest.replaceProperty(I18nManager, 'isRTL', true)
      scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo')
      await render(row(['one', 'two', 'three'], onSwipe))
      const list = screen.getByTestId('card-row')
      await fireEvent(list, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 264 } } })
      await fireEvent(list, 'contentSizeChange', 1000, 264)
      expect(scrollTo).toHaveBeenLastCalledWith(START)
      await fireEvent(list, 'scrollBeginDrag')
      scrollTo.mockClear()
    }
    afterEach(() => jest.restoreAllMocks())

    // The home's quick picks on a small market: one card, and the row has room to spare.
    it('a row of one card asks for the point short of its start, and lets the phone take it', async () => {
      jest.replaceProperty(I18nManager, 'isRTL', true)
      scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo')
      await render(row(['one']))
      const list = screen.getByTestId('card-row')
      await fireEvent(list, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 264 } } })
      await fireEvent(list, 'contentSizeChange', 276, 264)

      expect(scrollTo).toHaveBeenLastCalledWith({ x: -124, animated: false })
      expect(list.props.scrollToOverflowEnabled).toBe(true)
    })

    it('a new first card takes the row back to its start', async () => {
      await openAndSwipe()
      await screen.rerender(row(['new', 'one', 'two']))
      expect(scrollTo).toHaveBeenLastCalledWith(START)
    })

    it('a card that comes or goes further along leaves the row where it is', async () => {
      await openAndSwipe()
      await screen.rerender(row(['one', 'three', 'four']))
      expect(scrollTo).not.toHaveBeenCalled()
    })

    it('still tells its page of a swipe', async () => {
      const onSwipe = jest.fn()
      await openAndSwipe(onSwipe)
      expect(onSwipe).toHaveBeenCalledTimes(1)
    })
  })
})
