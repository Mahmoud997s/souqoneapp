import React from 'react'
import { I18nManager, ScrollView, Text } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { SwipeRow } from '../SwipeRow'

const ROOM = 400

let scrollTo: jest.SpyInstance
const row = () => screen.getByTestId('row')

/** What the phone tells a row: the room it has, and how wide what stands in it is. */
const giveRoom = (width: number) => fireEvent(row(), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height: 80 } } })
const fill = (width: number) => fireEvent(row(), 'contentSizeChange', width, 80)

async function openRow({ isRTL = true } = {}) {
  jest.replaceProperty(I18nManager, 'isRTL', isRTL)
  await render(
    <SwipeRow testID="row">
      <Text>تويوتا</Text>
    </SwipeRow>,
  )
  scrollTo.mockClear()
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
