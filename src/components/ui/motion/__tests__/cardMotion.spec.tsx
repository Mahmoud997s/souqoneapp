import React from 'react'
import { Text } from 'react-native'
import { render, renderHook, act } from '@testing-library/react-native'
import * as Haptics from 'expo-haptics'
import { makeMutable } from 'react-native-reanimated'
import { CardImageParallaxProvider, ParallaxImageLayer, useCardMotionList } from '../CardImageParallax'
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
