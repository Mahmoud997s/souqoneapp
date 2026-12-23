import React, { useState } from 'react'
import Animated from 'react-native-reanimated'
import { act, render, screen } from '@testing-library/react-native'
import { usePressShrink } from '../usePressShrink'

// The library's mock makes a new value on every render; the phone keeps one.
jest.mock('react-native-reanimated', () => {
  const base = jest.requireActual('react-native-reanimated/mock')
  return { ...base, useSharedValue: (initial: number) => jest.requireActual('react').useState(() => base.useSharedValue(initial))[0] }
})

let press: ReturnType<typeof usePressShrink>['handlers']
let redraw: () => void

function Card() {
  const { style, handlers } = usePressShrink(0.99)
  const [, setDraws] = useState(0)
  press = handlers
  redraw = () => setDraws((draws) => draws + 1)
  return <Animated.View testID="card" style={style} />
}

it('shrinks under the finger and comes back when it lifts', async () => {
  await render(<Card />)
  const scaleAfter = async (move: () => void) => {
    // The phone reads the value as it changes; the test draws again to read it.
    await act(async () => {
      move()
      redraw()
    })
    return screen.getByTestId('card').props.style.transform
  }
  expect(await scaleAfter(press.onPressIn)).toEqual([{ scale: 0.99 }])
  expect(await scaleAfter(press.onPressOut)).toEqual([{ scale: 1 }])
})
