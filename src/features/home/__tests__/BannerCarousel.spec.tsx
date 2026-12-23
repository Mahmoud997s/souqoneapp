import React from 'react'
import { Dimensions, I18nManager, StyleSheet } from 'react-native'
import { fireEvent, render } from '@testing-library/react-native'
import { BannerCarousel } from '../components/blocks/BannerCarousel'

const SCREEN = Dimensions.get('window').width
const BANNER = Math.round((SCREEN * 384) / 430)
const CONTENT = BANNER * 3 + 10 * 2 + 16 * 2

describe('the banners', () => {
  const setRtl = (isRTL: boolean) => jest.replaceProperty(I18nManager, 'isRTL', isRTL)
  afterEach(() => jest.restoreAllMocks())

  it('read their title and text, and give the pressed one', async () => {
    const onOpen = jest.fn()
    const ui = await render(<BannerCarousel onOpen={onOpen} />)
    await fireEvent.press(ui.getByRole('button', { name: 'خدمات قريبة منك، ورش وصيانة وفحص حسب موقعك' }))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'services' }))
  })

  it.each([
    ['right to left', true],
    ['left to right', false],
  ])('the dots follow the swipe, %s', async (_direction, isRTL) => {
    setRtl(isRTL)
    const ui = await render(<BannerCarousel onOpen={jest.fn()} />)
    const shownAfter = async (swiped: number) => {
      const x = isRTL ? CONTENT - SCREEN - swiped : swiped
      await fireEvent.scroll(ui.getByTestId('home-banners-row'), {
        nativeEvent: { contentOffset: { x, y: 0 }, contentSize: { width: CONTENT }, layoutMeasurement: { width: SCREEN } },
      })
      return ['post', 'operator', 'services'].filter(
        (id) => StyleSheet.flatten(ui.getByTestId(`home-banner-dot-${id}`).props.style).width === 20,
      )
    }
    expect(await shownAfter(0)).toEqual(['post'])
    expect(await shownAfter(BANNER + 10)).toEqual(['operator'])
    expect(await shownAfter(CONTENT - SCREEN)).toEqual(['services'])
    expect(await shownAfter(-30)).toEqual(['post'])
  })
})
