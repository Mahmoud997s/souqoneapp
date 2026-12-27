import React, { Profiler } from 'react'
import { Dimensions, I18nManager, ScrollView, StyleSheet } from 'react-native'
import { Image } from 'expo-image'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { makeMutable, useReducedMotion, type SharedValue } from 'react-native-reanimated'
import { PERSON_BANNER } from '../../../components/ui/personBannerLayout'
import { HOME_BANNERS } from '../../../constants/homeBanners'
import { useAppActive } from '../../../hooks/useAppActive'
import { BannerCarousel } from '../components/blocks/BannerCarousel'
import { HomeMotion } from '../components/blocks/HomeMotion'
import { HOME } from '../homeTokens'

// The library itself, so the dots really follow the row.
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: jest.fn(() => false),
}))
jest.mock('../../../hooks/useAppActive', () => ({ useAppActive: jest.fn(() => true) }))
jest.mock('expo-image', () => ({ Image: jest.fn(() => null) }))

const SCREEN = Dimensions.get('window').width
const STEP = Math.round((SCREEN * 384) / 430) + 10
const CONTENT = STEP * 4 - 10 + 16 * 2
/** What of the row is off the screen. */
const HIDDEN_PART = CONTENT - SCREEN
const IDS = ['post', 'operator', 'services', 'equipment']
const NEVER = makeMutable(false)

const row = () => screen.getByTestId('home-banners-row')
const setRtl = (isRTL: boolean) => jest.replaceProperty(I18nManager, 'isRTL', isRTL)
/** Moves the row as a finger or a turn does. In Arabic the phone counts from the row's end. */
const swipeTo = (swiped: number) =>
  fireEvent.scroll(row(), {
    nativeEvent: {
      contentOffset: { x: I18nManager.isRTL ? HIDDEN_PART - swiped : swiped, y: 0 },
      contentSize: { width: CONTENT, height: 128 },
      layoutMeasurement: { width: SCREEN, height: 128 },
    },
  })
const shownDots = () =>
  IDS.filter((id) => screen.getByTestId(`home-banner-dot-${id}`).props.jestAnimatedStyle.value.width === HOME.banner.dotShown)

beforeEach(() => {
  jest.useFakeTimers()
  jest.mocked(useReducedMotion).mockReturnValue(false)
  jest.mocked(useAppActive).mockReturnValue(true)
})
afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('the banners', () => {
  it('read their title and text, and give the pressed one', async () => {
    const onOpen = jest.fn()
    const ui = await render(<BannerCarousel onOpen={onOpen} />)
    await fireEvent.press(ui.getByRole('button', { name: 'خدمات قريبة منك، ورش وصيانة وفحص حسب موقعك' }))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'services' }))
  })

  it('stand in the approved order, each on its own picture with its own person', async () => {
    jest.mocked(Image).mockClear()
    await render(<BannerCarousel onOpen={jest.fn()} />)
    expect(HOME_BANNERS.map(({ id }) => id)).toEqual(IDS)
    expect(jest.mocked(Image).mock.calls.map(([{ source }]) => source)).toEqual(
      HOME_BANNERS.flatMap(({ scene, person }) => [scene, person.image]),
    )
  })

  it('make room for the heads and the shadow without moving anything around them', async () => {
    const ui = await render(<BannerCarousel onOpen={jest.fn()} />)
    const { paddingBottom } = StyleSheet.flatten(row().props.contentContainerStyle)
    const { marginTop, marginBottom } = StyleSheet.flatten(row().props.style)
    const { height } = StyleSheet.flatten(ui.getByTestId('home-banner-post').props.style)
    expect(height + paddingBottom + marginTop + marginBottom).toBe(PERSON_BANNER.height)
    expect(height - PERSON_BANNER.height).toBe(12)
  })

  it('make a line smaller before they cut it', async () => {
    const ui = await render(<BannerCarousel onOpen={jest.fn()} />)
    for (const { title, text } of HOME_BANNERS) {
      for (const line of [title, text]) expect(ui.getByText(line).props).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true })
    }
  })

  it.each([
    ['right to left', true],
    ['left to right', false],
  ])('the dots follow the swipe, %s', async (_direction, isRTL) => {
    setRtl(isRTL)
    await render(<BannerCarousel onOpen={jest.fn()} />)
    const shownAfter = async (swiped: number) => {
      await swipeTo(swiped)
      await act(async () => jest.advanceTimersByTime(50))
      return shownDots()
    }
    expect(await shownAfter(0)).toEqual(['post'])
    expect(await shownAfter(STEP)).toEqual(['operator'])
    expect(await shownAfter(HIDDEN_PART)).toEqual(['equipment'])
    expect(await shownAfter(-30)).toEqual(['post'])
  })
})

describe('the turn of the banners', () => {
  const { turnEveryMs, turnAfterTouchMs } = HOME.banner
  /** For the row to hear that it may turn, or may not. */
  const SETTLE = 100
  const pass = (ms: number) => act(async () => jest.advanceTimersByTime(ms))
  let timesDrawn: number
  let scrollTo: jest.SpyInstance

  interface RowProps {
    shown?: SharedValue<boolean>
    isPageOpen?: boolean
  }
  const SHOWN = makeMutable(true)
  const Row = ({ shown = SHOWN, isPageOpen = true }: RowProps) => (
    <Profiler id="all that moves the banners, and the banners" onRender={() => (timesDrawn += 1)}>
      <HomeMotion picksShown={NEVER} bannersShown={shown} tilesShown={NEVER} isPageOpen={isPageOpen}>
        <BannerCarousel onOpen={open} />
      </HomeMotion>
    </Profiler>
  )
  const open = jest.fn()

  beforeEach(() => {
    timesDrawn = 0
    scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo')
    scrollTo.mockClear()
  })

  it.each([
    ['right to left', true, [HIDDEN_PART - STEP, HIDDEN_PART - 2 * STEP, 0, HIDDEN_PART]],
    ['left to right', false, [STEP, 2 * STEP, HIDDEN_PART, 0]],
  ])('goes one on every 5.5 seconds and starts over after the last, %s, with nothing drawn again', async (_direction, isRTL, places) => {
    setRtl(isRTL)
    await render(<Row />)
    expect(turnEveryMs).toBe(5500)
    const drawn = timesDrawn
    await pass(turnEveryMs - 50)
    expect(scrollTo).not.toHaveBeenCalled()
    await pass(50)
    for (const [turns, x] of places.entries()) {
      expect(scrollTo).toHaveBeenCalledTimes(turns + 1)
      expect(scrollTo).toHaveBeenLastCalledWith({ x, animated: true })
      await swipeTo(isRTL ? HIDDEN_PART - x : x)
      await pass(turnEveryMs)
    }
    expect(timesDrawn).toBe(drawn)
  })

  it('waits 6 seconds after a finger has left the row, and does not turn under it', async () => {
    await render(<Row />)
    await pass(SETTLE)
    await fireEvent(row(), 'touchStart')
    await fireEvent(row(), 'scrollBeginDrag')
    await pass(10_000)
    expect(scrollTo).not.toHaveBeenCalled()
    await fireEvent(row(), 'scrollEndDrag')
    await pass(turnAfterTouchMs - 50)
    expect(scrollTo).not.toHaveBeenCalled()
    await pass(50)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    await pass(turnEveryMs)
    expect(scrollTo).toHaveBeenCalledTimes(2)
  })

  it.each(['touchEnd', 'touchCancel'])('goes on after a touch that was no swipe: %s', async (ending) => {
    await render(<Row />)
    await fireEvent(row(), 'touchStart')
    await fireEvent(row(), ending)
    await pass(turnAfterTouchMs)
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('stops while the row is off the screen, also when a finger leaves it then, and starts again with a full wait', async () => {
    const shown = makeMutable(true)
    const setShown = (value: boolean) =>
      act(async () => {
        shown.value = value
      })
    await render(<Row shown={shown} />)
    await pass(turnEveryMs - 2 * SETTLE)
    await setShown(false)
    await pass(SETTLE)
    await fireEvent(row(), 'touchEnd')
    await pass(30_000)
    expect(scrollTo).not.toHaveBeenCalled()
    await setShown(true)
    await pass(turnEveryMs - 100)
    expect(scrollTo).not.toHaveBeenCalled()
    await pass(200)
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('stops while another page is open, and draws no banner for it', async () => {
    const view = await render(<Row />)
    const cards = jest.mocked(Image).mock.calls.length
    await view.rerender(<Row isPageOpen={false} />)
    await pass(30_000)
    expect(scrollTo).not.toHaveBeenCalled()
    await view.rerender(<Row />)
    await pass(SETTLE)
    await pass(turnEveryMs)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(jest.mocked(Image).mock.calls.length).toBe(cards)
  })

  it.each([
    ['while another app is in front', () => jest.mocked(useAppActive).mockReturnValue(false)],
    ['with reduced motion', () => jest.mocked(useReducedMotion).mockReturnValue(true)],
  ])('never comes %s', async (_when, arrange) => {
    arrange()
    await render(<Row />)
    await pass(30_000)
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
