import React from 'react'
import { StyleSheet } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { fireEvent, render, renderHook } from '@testing-library/react-native'
import { NewAdsPill, NewAdsRoom } from '../components/list/NewAdsPill'

// On the phone a reaction runs when a value it reads changes; here, each time the room is drawn.
jest.mock('react-native-reanimated', () => {
  const { useRef, useState } = require('react')
  const base = jest.requireActual('react-native-reanimated/mock')
  return {
    ...base,
    useSharedValue: (initial: unknown) => useState(() => base.useSharedValue(initial))[0],
    useAnimatedReaction: (read: () => unknown, react: (now: unknown, before: unknown) => void) => {
      const before = useRef(null)
      const now = read()
      react(now, before.current)
      before.current = now
    },
  }
})

describe('the new ads pill', () => {
  it('is not there without new ads', async () => {
    const ui = await render(<NewAdsPill count={0} capped={false} onPress={jest.fn()} />)
    expect(ui.toJSON()).toBeNull()
  })

  it.each([
    [1, false, 'إعلان جديد'],
    [5, false, '5 إعلانات جديدة'],
    [99, true, '+99 إعلانات جديدة'],
  ])('%s new ads, capped %s: %s', async (count, capped, text) => {
    const onPress = jest.fn()
    const ui = await render(<NewAdsPill count={count} capped={capped} onPress={onPress} />)
    await fireEvent.press(ui.getByRole('button', { name: text }))
    expect(onPress).toHaveBeenCalledTimes(1)
  })
})

describe('its room under the header', () => {
  it('opens only once the page is at its top, stays while it scrolls, and closes with the pill', async () => {
    const { result } = await renderHook(() => useSharedValue(400))
    const scrollY = result.current
    const ui = await render(<NewAdsRoom isOpen={false} scrollY={scrollY} />)
    const heightWhen = async (isOpen: boolean, y: number) => {
      scrollY.value = y
      await ui.rerender(<NewAdsRoom isOpen={isOpen} scrollY={scrollY} />)
      return StyleSheet.flatten(ui.getByTestId('home-new-ads-room').props.style).height
    }
    expect(await heightWhen(true, 400)).toBe(0)
    expect(await heightWhen(true, 0)).toBe(46)
    expect(await heightWhen(true, 300)).toBe(46)
    expect(await heightWhen(false, 300)).toBe(0)
  })
})
