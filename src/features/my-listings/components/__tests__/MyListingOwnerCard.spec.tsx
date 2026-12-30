import React from 'react'
import { StyleSheet } from 'react-native'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { cardHandlers, myListing } from '../../../../__tests__/helpers/myListings'
import { makeAuthUser } from '../../../../__tests__/helpers/typedFixtures'
import { useAuthStore } from '../../../../store/authStore'
import type { MyListingItem } from '../../../../types/my-listings.types'
import type { OwnerCardSize } from '../../../../components/cards/cardSize'
import { getCardModel } from '../../../../components/cards/model/cardModel'
import { MyListingOwnerCard } from '../MyListingOwnerCard'

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))
// The native image view hides the address it was given; the plain one keeps it.
jest.mock('expo-image', () => ({ Image: (props: object) => jest.requireActual('react').createElement('Image', props) }))
// The real rules, counted: a card asks for its model once each time it is drawn.
jest.mock('../../../../components/cards/model/cardModel', () => {
  const actual = jest.requireActual('../../../../components/cards/model/cardModel')
  return { ...actual, getCardModel: jest.fn(actual.getCardModel) }
})

/** A card reads itself out as one label, so its words are hidden from screen readers. */
const HIDDEN = { includeHiddenElements: true }
const PHOTO = 'https://res.cloudinary.com/souqone/image/upload/v1/cars/camry.jpg'

const car = (changes: Record<string, unknown> = {}) =>
  myListing('cars', {
    title: 'تويوتا كامري',
    price: 8500,
    condition: 'USED',
    governorateRef: { nameAr: 'مسقط' },
    wilayaRef: { nameAr: 'السيب' },
    images: [{ url: PHOTO }],
    user: { id: 'owner-1', displayName: 'أحمد الهنائي' },
    ...changes,
  })

const { onOpen, onEdit, onMenu } = cardHandlers()
const card = (item: MyListingItem, size: OwnerCardSize = 'large', isBusy = false) => (
  <MyListingOwnerCard item={item} size={size} isBusy={isBusy} onOpen={onOpen} onEdit={onEdit} onMenu={onMenu} />
)

const labels = () => screen.getAllByRole('button').map((button) => button.props.accessibilityLabel)
const isFaded = () => screen.getByTestId('card-photo', HIDDEN).props.style.some((part: unknown) => part && Reflect.get(part, 'opacity') === 0.5)

beforeEach(() => {
  jest.clearAllMocks()
  useAuthStore.setState({ user: makeAuthUser({ id: 'owner-1' }), isLoggedIn: true })
})

describe('MyListingOwnerCard', () => {
  it.each<OwnerCardSize>(['large', 'row'])('%s: opens the listing, edits it, and opens its menu', async (size) => {
    const item = car()
    await render(card(item, size))

    expect(labels()).toEqual([
      expect.stringContaining('نشط'),
      'تعديل الإعلان: تويوتا كامري',
      'خيارات الإعلان: تويوتا كامري',
    ])
    await fireEvent.press(screen.getByTestId('listing-card-open'))
    await fireEvent.press(screen.getByTestId('owner-edit'))
    await fireEvent.press(screen.getByTestId('owner-menu'))
    for (const asked of [onOpen, onEdit, onMenu]) expect(asked).toHaveBeenCalledWith(item)
  })

  it('shows the mark, the status and the place, and never the seller', async () => {
    await render(card(car()))
    for (const words of ['مستعمل', 'نشط', 'مسقط، السيب', '8,500 ر.ع']) expect(screen.getByText(words, HIDDEN)).toBeTruthy()
    expect(screen.queryByText('أحمد الهنائي', HIDDEN)).toBeNull()
    expect(isFaded()).toBe(false)
  })

  it('in a row, asks for a smaller photo and names the wilaya only', async () => {
    await render(card(car(), 'row'))
    expect(screen.getByTestId('card-photo', HIDDEN).props.source.uri).toContain('/w_600,f_auto,q_auto/')
    expect(screen.queryByTestId('card-photo-count', HIDDEN)).toBeNull()
    expect(screen.getByText('السيب', HIDDEN)).toBeTruthy()
  })

  it('fades the photo of a sold car and cannot edit it', async () => {
    await render(card(car({ status: 'SOLD' })))
    expect(isFaded()).toBe(true)
    // The status is said once, in its own place.
    expect(screen.getAllByText('مباع', HIDDEN)).toHaveLength(1)
    expect(screen.queryByTestId('owner-edit')).toBeNull()
    expect(screen.getByTestId('owner-menu')).toBeTruthy()
  })

  it.each<OwnerCardSize>(['large', 'row'])('%s: says why the admins hid the listing', async (size) => {
    await render(card(car({ hiddenByModeration: true, moderationReason: 'صور مخالفة' }), size))
    expect(screen.getByText('مخفي من الإدارة', HIDDEN)).toBeTruthy()
    expect(screen.getByText('السبب: صور مخالفة', HIDDEN)).toBeTruthy()
  })

  it.each<OwnerCardSize>(['large', 'row'])('%s: its buttons are pressed 44 high and wide', async (size) => {
    await render(card(car(), size))
    const { hitSlop, style } = screen.getByTestId('owner-menu').props
    const drawn = StyleSheet.flatten(style)
    const reach = typeof hitSlop === 'number' ? hitSlop : hitSlop.top
    expect([drawn.width + 2 * reach, drawn.height + 2 * reach]).toEqual([44, 44])

    const edit = screen.getByTestId('owner-edit').props
    expect(StyleSheet.flatten(edit.style).height + edit.hitSlop.top + edit.hitSlop.bottom).toBe(44)
  })

  it('takes no press while the server is working', async () => {
    await render(card(car(), 'large', true))
    expect(screen.getByTestId('owner-busy')).toBeTruthy()
    await fireEvent.press(screen.getByTestId('owner-edit'))
    await fireEvent.press(screen.getByTestId('owner-menu'))
    expect(onEdit).not.toHaveBeenCalled()
    expect(onMenu).not.toHaveBeenCalled()
  })

  it("an operator says whether they take work in the buttons' row, with no heart and no contact", async () => {
    const operator = myListing('operators', {
      isAvailableForWork: false,
      // Not every row says whose it is; the screen it is on does.
      user: { displayName: 'سالم البلوشي' },
    })
    await render(card(operator))
    expect(screen.getAllByText('غير متاح حالياً', HIDDEN)).toHaveLength(1)
    expect(labels()).toEqual([
      expect.stringContaining('غير متاح حالياً'),
      'تعديل الإعلان: سالم البلوشي',
      'خيارات الإعلان: سالم البلوشي',
    ])
    await fireEvent.press(screen.getByTestId('owner-menu'))
    expect(onMenu).toHaveBeenCalledWith(operator)
  })

  it('shows the listings as hidden once the account waits to be deleted', async () => {
    await render(card(car()))
    await act(async () => useAuthStore.getState().updateUser({ deletionScheduledAt: '2026-12-27T00:00:00.000Z' }))
    expect(screen.getByText('مخفي مؤقتًا', HIDDEN)).toBeTruthy()
    expect(isFaded()).toBe(true)
  })

  it('is not drawn again with its list', async () => {
    const item = car()
    const view = await render(card(item))
    const drawn = jest.mocked(getCardModel).mock.calls.length
    await view.rerender(card(item))
    expect(getCardModel).toHaveBeenCalledTimes(drawn)
    await view.rerender(card(item, 'large', true))
    expect(getCardModel).toHaveBeenCalledTimes(drawn + 1)
  })
})
