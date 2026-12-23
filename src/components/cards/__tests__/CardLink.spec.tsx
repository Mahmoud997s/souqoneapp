import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import { favoritesApi } from '../../../api/favorites'
import { useAuthStore } from '../../../store/authStore'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../../utils/mappers'
import { axiosOk } from '../../../__tests__/helpers/typedFixtures'
import { CardLink } from '../CardLink'
import { getCardModel } from '../model/cardModel'

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(), add: jest.fn() } }))
// The real rules, counted: the card asks for its model once each time it is drawn.
jest.mock('../model/cardModel', () => {
  const actual = jest.requireActual('../model/cardModel')
  return { ...actual, getCardModel: jest.fn(actual.getCardModel) }
})

const HIDDEN = { includeHiddenElements: true }

const row = {
  id: 'ad-1',
  title: 'إعلان',
  governorateRef: { nameAr: 'مسقط' },
  wilayaRef: { nameAr: 'السيب' },
  user: { id: 'seller-1', displayName: 'أحمد الهنائي', isVerified: true },
}

let client: QueryClient
const link = (props: React.ComponentProps<typeof CardLink>) => (
  <QueryClientProvider client={client}>
    <CardLink {...props} />
  </QueryClientProvider>
)

/** Draws the card and waits for the viewer's favourites, as the open app has them. */
async function show(props: React.ComponentProps<typeof CardLink>) {
  const view = await render(link(props))
  await act(async () => undefined)
  return view
}

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  jest.mocked(favoritesApi.ids).mockResolvedValue(axiosOk([]))
  useAuthStore.setState({ user: null, isLoggedIn: false })
})
afterEach(() => client.clear())

describe('CardLink', () => {
  it.each<[string, UnifiedCardItem, string]>([
    ['car', mapListingToCard(row), '/cars/[id]'],
    ['bus', mapBusToCard(row), '/buses/[id]'],
    ['equipment', mapEquipmentToCard(row), '/equipment/[id]'],
    ['part', mapPartToCard(row), '/parts/[id]'],
    ['service', mapServiceToCard(row), '/services/[id]'],
  ])('a %s card opens its own page', async (_section, item, pathname) => {
    await show({ item })
    await fireEvent.press(screen.getByTestId('listing-card-open'))
    expect(router.push).toHaveBeenCalledWith({ pathname, params: { id: 'ad-1' } })
  })

  it("draws an operator on the operator's card, whose person is always shown", async () => {
    await show({ item: mapOperatorToCard(row), seller: 'hidden' })
    expect(screen.getByText('أحمد الهنائي', HIDDEN)).toBeTruthy()

    await fireEvent.press(screen.getByTestId('operator-card-open'))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/equipment/operators/[id]', params: { id: 'ad-1' } })
  })

  it('shows the seller unless it is told not to', async () => {
    await show({ item: mapListingToCard(row) })
    expect(screen.getByTestId('card-seller-name', HIDDEN)).toHaveTextContent('أحمد الهنائي')
  })

  it('with the seller hidden, keeps the place and the buttons', async () => {
    await show({ item: mapListingToCard(row), seller: 'hidden' })

    expect(screen.queryByTestId('card-seller-name', HIDDEN)).toBeNull()
    expect(screen.queryByTestId('card-seller-initial', HIDDEN)).toBeNull()
    expect(screen.getByText('مسقط، السيب', HIDDEN)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'مشاركة الإعلان' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'محادثة' })).toBeTruthy()
  })

  it('half as wide, says the place and leaves the seller and the buttons out', async () => {
    await show({ item: mapListingToCard(row), size: 'small' })
    expect(screen.getByText('مسقط، السيب', HIDDEN)).toBeTruthy()
    expect(screen.queryByText('أحمد الهنائي', HIDDEN)).toBeNull()
    expect(screen.queryByRole('button', { name: 'مشاركة الإعلان' })).toBeNull()
  })

  it('stays as it is when its list draws again with the same ad', async () => {
    const item = mapListingToCard(row)
    const view = await show({ item, seller: 'hidden' })
    const drawn = jest.mocked(getCardModel).mock.calls.length

    await view.rerender(link({ item, seller: 'hidden' }))
    expect(getCardModel).toHaveBeenCalledTimes(drawn)
  })
})
