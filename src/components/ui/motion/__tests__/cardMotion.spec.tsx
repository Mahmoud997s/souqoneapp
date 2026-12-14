import React from 'react'
import { Text } from 'react-native'
import { render, renderHook, act } from '@testing-library/react-native'
import * as Haptics from 'expo-haptics'
import { makeMutable } from 'react-native-reanimated'
import {
  CardImageParallaxProvider,
  PARALLAX_TRAVEL,
  ParallaxImageLayer,
  ParallaxListCell,
  parallaxShift,
  useCardMotionList,
} from '../CardImageParallax'
import { useHeartPulse } from '../useHeartPulse'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}))

const parallax = { scrollY: makeMutable(0), viewportHeight: 800, reduceMotion: false }
const inList = ({ children }: { children: React.ReactNode }) => (
  <CardImageParallaxProvider value={parallax}>{children}</CardImageParallaxProvider>
)

beforeEach(() => jest.mocked(Haptics.impactAsync).mockClear())

describe('card photo parallax', () => {
  it('stays still outside the home feed', async () => {
    const screen = await render(<ParallaxImageLayer><Text>photo</Text></ParallaxImageLayer>)
    expect(screen.getByText('photo')).toBeTruthy()
    expect(screen.queryByTestId('card-image-parallax')).toBeNull()
  })

  it('stays still in the home feed with reduced motion', async () => {
    const still = ({ children }: { children: React.ReactNode }) => (
      <CardImageParallaxProvider value={{ ...parallax, reduceMotion: true }}>{children}</CardImageParallaxProvider>
    )
    const screen = await render(<ParallaxImageLayer><Text>photo</Text></ParallaxImageLayer>, { wrapper: still })
    expect(screen.queryByTestId('card-image-parallax')).toBeNull()
  })

  it('moves the photo by where its frame sits on screen: none in the middle, half the travel at the edges', () => {
    expect(parallaxShift(400, 800)).toBeCloseTo(0)
    expect(parallaxShift(0, 800)).toBe(PARALLAX_TRAVEL / 2)
    expect(parallaxShift(800, 800)).toBe(-PARALLAX_TRAVEL / 2)
    expect(parallaxShift(-500, 800)).toBe(PARALLAX_TRAVEL / 2)
    expect(parallaxShift(600, 800)).toBeCloseTo(-PARALLAX_TRAVEL / 4)
    expect(parallaxShift(100, 0)).toBe(0)
  })

  it('gives the same move from one measure as from measuring every frame', () => {
    // Measured once at scroll 120 with the centre at 500 on screen: kept as 620 at scroll 0.
    const centreAtTop = 500 + 120
    for (const scroll of [120, 0, 300, 900]) {
      const measuredEveryFrame = 500 - (scroll - 120)
      expect(parallaxShift(centreAtTop - scroll, 800)).toBe(parallaxShift(measuredEveryFrame, 800))
    }
  })

  it('draws the list cell as the list would, and passes its layout on', async () => {
    const onLayout = jest.fn()
    const screen = await render(
      <ParallaxListCell testID="cell" style={{ top: 10 }} onLayout={onLayout}>
        <Text>card</Text>
      </ParallaxListCell>,
    )
    const cell = screen.getByTestId('cell')
    expect(cell.props.style).toEqual({ top: 10 })
    expect(screen.getByText('card')).toBeTruthy()
    const { fireEvent } = require('@testing-library/react-native')
    await fireEvent(cell, 'layout', { nativeEvent: { layout: { x: 0, y: 10, width: 300, height: 200 } } })
    expect(onLayout).toHaveBeenCalledTimes(1)
  })

  it('moves inside the home feed', async () => {
    const screen = await render(<ParallaxImageLayer><Text>photo</Text></ParallaxImageLayer>, { wrapper: inList })
    expect(screen.getByTestId('card-image-parallax')).toBeTruthy()
  })

  it('tells cards whether they are in the home feed', async () => {
    expect((await renderHook(() => useCardMotionList())).result.current.inList).toBe(false)
    expect((await renderHook(() => useCardMotionList(), { wrapper: inList })).result.current.inList).toBe(true)
  })
})

describe('heart pop', () => {
  it('taps the phone when a home card is saved', async () => {
    const { result } = await renderHook(() => useHeartPulse(), { wrapper: inList })
    await act(async () => result.current.pulse(true))
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light')
  })

  it('does nothing on unsave or outside the home feed', async () => {
    const home = await renderHook(() => useHeartPulse(), { wrapper: inList })
    await act(async () => home.result.current.pulse(false))
    const elsewhere = await renderHook(() => useHeartPulse())
    await act(async () => elsewhere.result.current.pulse(true))
    expect(Haptics.impactAsync).not.toHaveBeenCalled()
  })
})
