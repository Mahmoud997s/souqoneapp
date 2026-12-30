import React from 'react'
import { StyleSheet } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { cardHandlers, myListing } from '../../../../__tests__/helpers/myListings'
import type { MyListingItem, MySection } from '../../../../types/my-listings.types'
import { SectionRow } from '../SectionRow'

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))

/** The width of a card in a row (his drawing). */
const ROW_CARD = 218

const cards = cardHandlers()
const row = (section: MySection, items: MyListingItem[], onShowAll = jest.fn()) => (
  <SectionRow section={section} count={items.length} items={items} onShowAll={onShowAll} cards={cards} />
)

const cardWidths = () => screen.getAllByTestId('listing-card').map((card) => StyleSheet.flatten(card.props.style).width)

describe('SectionRow', () => {
  it('names the section, counts it, and opens it whole', async () => {
    const onShowAll = jest.fn()
    await render(row('cars', [myListing('cars')], onShowAll))
    expect(screen.getByText('سيارات')).toBeTruthy()
    expect(screen.getByText('1')).toBeTruthy()

    await fireEvent.press(screen.getByText('عرض الكل'))
    expect(onShowAll).toHaveBeenCalledWith('cars')
  })

  it('swipes its cards sideways, each at the width of the drawing', async () => {
    await render(row('cars', [myListing('cars', { id: 'one' }), myListing('cars', { id: 'two' })]))
    expect(screen.getByTestId('card-row').props.horizontal).toBe(true)
    expect(cardWidths()).toEqual([ROW_CARD, ROW_CARD])
  })

  it('shows other cars in the cards it already built', async () => {
    const cars = (ids: string[]) => row('cars', ids.map((id) => myListing('cars', { id, title: id })))
    const view = await render(cars(['one', 'two']))
    const built = screen.getAllByTestId('listing-card')

    await view.rerender(cars(['three', 'four']))
    expect(screen.getByText('three', { includeHiddenElements: true })).toBeTruthy()
    screen.getAllByTestId('listing-card').forEach((card, index) => expect(card === built[index]).toBe(true))
  })

  it('puts operators under each other, as wide as the screen', async () => {
    const operators = ['one', 'two'].map((id) => myListing('operators', { id, isAvailableForWork: true }))
    await render(row('operators', operators))
    expect(screen.getAllByTestId('owner-menu')).toHaveLength(2)
    expect(screen.queryByTestId('card-row')).toBeNull()
  })
})
