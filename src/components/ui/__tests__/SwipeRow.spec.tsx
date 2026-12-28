import React from 'react'
import { I18nManager, ScrollView, Text } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { SwipeRow } from '../SwipeRow'
import type { RowPart } from '../useRowStart'

const ROOM = 400

let scrollTo: jest.SpyInstance
const row = () => screen.getByTestId('row')

/** What the phone tells a row: the room it has, and how wide what stands in it is. */
const giveRoom = (width: number) => fireEvent(row(), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height: 80 } } })
const fill = (width: number) => fireEvent(row(), 'contentSizeChange', width, 80)

const drawnRow = (shown?: RowPart) => (
  <SwipeRow testID="row" shown={shown}>
    <Text>تويوتا</Text>
  </SwipeRow>
)

async function openRow({ isRTL = true, shown }: { isRTL?: boolean; shown?: RowPart } = {}) {
  jest.replaceProperty(I18nManager, 'isRTL', isRTL)
  const view = await render(drawnRow(shown))
  scrollTo.mockClear()
  return (next: RowPart) => view.rerender(drawnRow(next))
}

const part = (x: number): RowPart => ({ x, width: 80 })
const measured = async (contentWidth = 1000) => {
  await giveRoom(ROOM)
  await fill(contentWidth)
}

beforeEach(() => {
  scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo')
})
afterEach(() => jest.restoreAllMocks())

it.each([
  ['an Arabic row, whose start is on the right', true, 600],
  ['a row that starts on the left', false, 0],
])('%s opens at its first item, at once', async (_row, isRTL, x) => {
  await openRow({ isRTL })
  await giveRoom(ROOM)
  await fill(1000)
  expect(scrollTo.mock.calls).toEqual([[{ x, animated: false }]])
})

it('waits until the phone has measured both the row and what stands in it', async () => {
  await openRow()
  await fill(1000)
  expect(scrollTo).not.toHaveBeenCalled()
  await giveRoom(ROOM)
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 600, animated: false })
})

it('stays at its first item while more of them come', async () => {
  await openRow()
  await giveRoom(ROOM)
  await fill(32)
  await fill(1200)
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 800, animated: false })
})

it('is left where a finger put it, whatever comes after', async () => {
  await openRow()
  await giveRoom(ROOM)
  await fill(1000)
  scrollTo.mockClear()
  await fireEvent(row(), 'scrollBeginDrag')
  await fill(1100)
  await giveRoom(380)
  expect(scrollTo).not.toHaveBeenCalled()
})

it.each([
  ['left of what an Arabic row opens on', true, 100, 100],
  ['half out of it on its left', true, 560, 560],
  ['past its last point', true, -4, 0],
  ['already on it', true, 700, 600],
  ['right of what a row from the left opens on', false, 700, 380],
  ['past the end of a row from the left', false, 980, 600],
  ['already on a row from the left', false, 200, 0],
  ['touching the far edge of a row from the left', false, 320, 0],
  ['one point past that edge', false, 321, 1],
])('a part %s is in view as the row opens', async (_where, isRTL, x, stands) => {
  await openRow({ isRTL, shown: part(x) })
  await measured()
  expect(scrollTo.mock.calls).toEqual([[{ x: stands, animated: false }]])
})

// A short row opened on the left of an iPhone (Dec 29): the phone holds a point short of the start to zero before
// it counts it from the right, unless the row lets the point through.
it('a row shorter than its room is asked for a point short of its start, whatever it has to show', async () => {
  await openRow({ shown: part(20) })
  await measured(300)
  expect(scrollTo).toHaveBeenLastCalledWith({ x: -100, animated: false })
  expect(row().props.scrollToOverflowEnabled).toBe(true)
})

it('a part told after the row was measured is brought into view, also after a finger moved the row', async () => {
  const show = await openRow()
  await measured()
  await fireEvent(row(), 'scrollBeginDrag')
  scrollTo.mockClear()
  await show(part(100))
  expect(scrollTo.mock.calls).toEqual([[{ x: 100, animated: false }]])
})

it('a finger is not overruled while the part stays where it was', async () => {
  const show = await openRow({ shown: part(100) })
  await measured()
  await fireEvent(row(), 'scrollBeginDrag')
  scrollTo.mockClear()
  await show(part(100))
  await fill(1100)
  expect(scrollTo).not.toHaveBeenCalled()
})
