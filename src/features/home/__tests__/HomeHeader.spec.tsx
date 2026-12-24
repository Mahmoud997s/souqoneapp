import React from 'react'
import { StyleSheet } from 'react-native'
import { render, within } from '@testing-library/react-native'
import { HomeHeader } from '../components/header/HomeHeader'

const draw = (over: Partial<React.ComponentProps<typeof HomeHeader>> = {}) =>
  render(
    <HomeHeader
      place="السيب، مسقط"
      unread={0}
      onPlacePress={jest.fn()}
      onSearchPress={jest.fn()}
      onBellPress={jest.fn()}
      {...over}
    />,
  )

describe('the home header', () => {
  it('names the app and the place', async () => {
    const ui = await draw()
    expect(ui.getByRole('header', { name: 'سوق ون' })).toBeTruthy()
    expect(ui.getByRole('button', { name: 'الموقع: السيب، مسقط' })).toBeTruthy()
  })

  it('draws the name as its brand picture, whole, with no logo beside it', async () => {
    const ui = await draw()
    const name = ui.getByRole('header')
    expect(name.props.source).toEqual([require('../../../../assets/images/home/app-name.png')])
    expect(name.props.contentFit).toBe('contain')
    expect(StyleSheet.flatten(name.props.style)).toEqual({ width: 89, height: 25 })
    expect(ui.getAllByRole('header')).toHaveLength(1)
    expect(JSON.stringify(ui.toJSON())).not.toContain('auth-logo-ring')
  })

  it('stands the place on one line beside the name, 3 points under the middle, and cuts a long one before the buttons', async () => {
    const ui = await draw()
    const place = ui.getByTestId('home-place')
    const row = place.parent
    expect(StyleSheet.flatten(place.props.style)).toMatchObject({ top: 3, flexShrink: 1 })
    expect(StyleSheet.flatten(row?.props.style)).toMatchObject({ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' })
    expect(within(place).getByText('السيب، مسقط').props.numberOfLines).toBe(1)
    expect(row?.children).toEqual([ui.getByRole('header').parent, place])
  })

  it('has no number on the bell without notifications', async () => {
    const ui = await draw()
    expect(ui.getByRole('button', { name: 'الإشعارات' })).toBeTruthy()
    expect(ui.queryByTestId('home-bell-number')).toBeNull()
  })

  it.each([
    [1, '1'],
    [99, '99'],
    [100, '99+'],
  ])('%s unread shows and reads as %s', async (unread, number) => {
    const ui = await draw({ unread })
    expect(ui.getByText(number)).toBeTruthy()
    expect(ui.getByRole('button', { name: `الإشعارات، ${number} غير مقروءة` })).toBeTruthy()
  })
})
