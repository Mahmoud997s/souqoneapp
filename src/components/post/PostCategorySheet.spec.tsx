import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { Dimensions, StyleSheet } from 'react-native'
import { HOME_CATEGORIES } from '../../constants/homeCategories'
import { POST_CATEGORIES } from '../../constants/postCategories'
import { PostCategorySheet } from './PostCategorySheet'

const onSelectCategory = jest.fn()
const onCancel = jest.fn()

const draw = (bottomInset = 34) =>
  render(
    <PostCategorySheet
      categories={POST_CATEGORIES}
      topInset={59}
      bottomInset={bottomInset}
      onSelectCategory={onSelectCategory}
      onCancel={onCancel}
    />,
  )

const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style)

type Touch = { pageY: number; time: number }

/** What the phone sends for one finger; the pan reads the touches' history, not the event alone. */
function touchEvent({ pageY, time }: Touch, before: Touch) {
  return {
    nativeEvent: { touches: [{ pageY }], changedTouches: [], pageX: 0, pageY, timestamp: time },
    touchHistory: {
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: time,
      touchBank: [
        {
          touchActive: true,
          startPageX: 0,
          startPageY: 0,
          startTimeStamp: 0,
          currentPageX: 0,
          currentPageY: pageY,
          currentTimeStamp: time,
          previousPageX: 0,
          previousPageY: before.pageY,
          previousTimeStamp: before.time,
        },
      ],
    },
  }
}

/** Drags the top of the sheet this far down and lets go, in the order the phone asks the views. */
function dragDown(distance: number) {
  const pan = screen.getByTestId('post-category-drag').props
  const start = { pageY: 0, time: 0 }
  const at = (time: number) => touchEvent({ pageY: distance, time }, start)
  pan.onStartShouldSetResponderCapture(touchEvent(start, start))
  pan.onMoveShouldSetResponderCapture(at(100))
  if (!pan.onMoveShouldSetResponder(at(100))) return
  pan.onResponderGrant(at(100))
  pan.onResponderMove(at(101))
  pan.onResponderRelease(at(102))
}

beforeEach(() => jest.clearAllMocks())

describe('the sheet that asks what the new listing is', () => {
  it('names itself, and shows the five sections in order, each by its home name', async () => {
    await draw()
    expect(screen.getByRole('header', { name: 'ماذا تبيع؟' })).toBeTruthy()
    const names = POST_CATEGORIES.map(({ id }) => screen.getByTestId(`post-category-card-${id}`).props.accessibilityLabel)
    expect(names).toEqual(['سيارات', 'حافلات', 'معدات', 'خدمات', 'قطع غيار'])
  })

  it("uses the home's own pictures, and shows the wide one of the cars whole", async () => {
    await draw()
    for (const { id } of POST_CATEGORIES) {
      const photo = screen.getByTestId(`post-category-photo-${id}`)
      expect(photo.props.source).toEqual([HOME_CATEGORIES.find((section) => section.id === id)?.image])
      expect(photo.props.contentFit).toBe(id === 'cars' ? 'contain' : 'cover')
    }
  })

  it('gives every card a third of the row', async () => {
    await draw()
    const { gap, paddingHorizontal } = StyleSheet.flatten(
      screen.getByTestId('post-category-list').props.contentContainerStyle,
    )
    const { width: screenWidth } = Dimensions.get('window')
    for (const { id } of POST_CATEGORIES) {
      const { width } = styleOf(`post-category-card-${id}`)
      const row = 3 * width + 2 * gap + 2 * paddingHorizontal
      expect(row).toBeLessThanOrEqual(screenWidth)
      expect(row).toBeGreaterThan(screenWidth - 3)
    }
  })

  it('leaves room for the bar at the bottom of the phone, and never covers the status bar', async () => {
    await draw(34)
    const list = screen.getByTestId('post-category-list')
    expect(StyleSheet.flatten(list.props.contentContainerStyle).paddingBottom).toBe(50)
    expect(styleOf('post-category-sheet').maxHeight).toBe(Dimensions.get('window').height - 59)
  })

  it('opens the section that was pressed', async () => {
    await draw()
    await fireEvent.press(screen.getByRole('button', { name: 'معدات' }))
    expect(onSelectCategory).toHaveBeenCalledTimes(1)
    expect(onSelectCategory).toHaveBeenCalledWith('equipment')
    expect(onCancel).not.toHaveBeenCalled()
  })
})

describe('closing it', () => {
  it('closes on a press outside it', async () => {
    await draw()
    await fireEvent.press(screen.getByRole('button', { name: 'إغلاق' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('closes when its top is dragged down', async () => {
    await draw()
    dragDown(90)
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it.each([5, 40])('stays open when the finger moves only %s down', async (distance) => {
    await draw()
    dragDown(distance)
    expect(onCancel).not.toHaveBeenCalled()
  })

  it("closes on the screen reader's own way out", async () => {
    const ui = await draw()
    const root = ui.toJSON()
    if (!root || Array.isArray(root)) throw new Error('the sheet draws one root')
    root.props.onAccessibilityEscape()
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
