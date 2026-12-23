import React from 'react'
import { render } from '@testing-library/react-native'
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
    expect(ui.getByRole('button', { name: 'موقعك: السيب، مسقط، اضغط للتغيير' })).toBeTruthy()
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
