import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { HomeNewAdsPill } from '../components/HomeFeedStates'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { Spacing } from '../../../constants/spacing'

jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'))

const wrapStyle = (ui: Awaited<ReturnType<typeof render>>) =>
  StyleSheet.flatten(ui.getByTestId('home-new-ads-pill').parent?.props.style)

describe('new listings pill (plan 6.6)', () => {
  it('shows nothing without new listings', async () => {
    const ui = await render(<HomeNewAdsPill count={0} capped={false} onPress={jest.fn()} />)
    expect(ui.queryByTestId('home-new-ads-pill')).toBeNull()
  })

  it('sits under the moving header, says how many, and refreshes on tap', async () => {
    const onPress = jest.fn()
    const ui = await render(
      <HomeNewAdsPill count={3} capped={false} onPress={onPress} headerBottom={{ value: 180 } as never} />,
    )
    expect(ui.getByText(HOME_FEED_TEXTS.newAds(3, false))).toBeTruthy()
    expect(wrapStyle(ui)).toMatchObject({ position: 'absolute', top: 180 + Spacing.space3 })
    await fireEvent.press(ui.getByTestId('home-new-ads-pill'))
    expect(onPress).toHaveBeenCalled()
  })

  it('only fades in with reduced motion: no rise and no scale', async () => {
    const ui = await render(
      <HomeNewAdsPill count={1} capped={false} onPress={jest.fn()} headerBottom={{ value: 100 } as never} reduceMotion />,
    )
    expect(wrapStyle(ui).transform).toEqual([])
  })
})
