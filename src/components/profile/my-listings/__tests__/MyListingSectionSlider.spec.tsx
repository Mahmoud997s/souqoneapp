import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { cardHandlers, myListing } from '../../../../__tests__/helpers/myListings'
import { MY_LISTINGS_SECTIONS_CONFIG } from '../../../../constants/myListingsSections'
import type { MyListingEntityType, MyListingItem } from '../../../../types/my-listings.types'
import { MyListingSectionSlider } from '../MyListingSectionSlider'

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))

/** The width of a card in a row (his drawing). */
const ROW_CARD = 218

function section(entityType: MyListingEntityType, items: MyListingItem[], onSelectCategory = jest.fn()) {
  const config = MY_LISTINGS_SECTIONS_CONFIG.find((one) => one.entityType === entityType)
  if (!config) throw new Error(`My listings has no ${entityType} section`)
  return <MyListingSectionSlider config={config} items={items} onSelectCategory={onSelectCategory} cards={cardHandlers()} />
}

const cardWidths = () =>
  screen.getAllByTestId('listing-card').map((card) => StyleSheet.flatten(card.props.style).width)

describe('MyListingSectionSlider', () => {
  it('names the section, counts it, and opens its tab', async () => {
    const onSelectCategory = jest.fn()
    await render(section('car', [myListing('cars')], onSelectCategory))
    expect(screen.getByText('إعلانات السيارات')).toBeTruthy()
    expect(screen.getByText('1')).toBeTruthy()

    await fireEvent.press(screen.getByText('عرض الكل'))
    expect(onSelectCategory).toHaveBeenCalledWith('cars')
  })

  it('swipes its cards sideways, each at the width of the drawing', async () => {
    await render(section('car', [myListing('cars', { id: 'one' }), myListing('cars', { id: 'two' })]))
    expect(screen.getByTestId('card-row').props.horizontal).toBe(true)
    expect(cardWidths()).toEqual([ROW_CARD, ROW_CARD])
  })

  it('shows other cars in the cards it already built', async () => {
    const cars = (ids: string[]) => section('car', ids.map((id) => myListing('cars', { id, title: id })))
    const view = await render(cars(['one', 'two']))
    const built = screen.getAllByTestId('listing-card')

    await view.rerender(cars(['three', 'four']))
    expect(screen.getByText('three', { includeHiddenElements: true })).toBeTruthy()
    screen.getAllByTestId('listing-card').forEach((card, index) => expect(card === built[index]).toBe(true))
  })

  it('puts operators under each other, as wide as the screen', async () => {
    const operators = ['one', 'two'].map((id) => myListing('operators', { id, isAvailableForWork: true }))
    await render(section('operator', operators))
    expect(screen.getAllByTestId('owner-menu')).toHaveLength(2)
    expect(screen.queryByTestId('card-row')).toBeNull()
  })
})
