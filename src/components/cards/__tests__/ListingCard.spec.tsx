import React from 'react'
import { Share, StyleSheet } from 'react-native'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { favoritesApi } from '../../../api/favorites'
import { useAuthStore } from '../../../store/authStore'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { mapListingToCard } from '../../../utils/mappers'
import { ListingCard } from '../ListingCard'
import { getCardModel } from '../model/cardModel'

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(), add: jest.fn() } }))
// The native image view hides the address it was given; the plain one keeps it.
jest.mock('expo-image', () => ({ Image: (props: object) => jest.requireActual('react').createElement('Image', props) }))
// The real rules, counted: the card asks for its model once each time it is drawn.
jest.mock('../model/cardModel', () => {
  const actual = jest.requireActual('../model/cardModel')
  return { ...actual, getCardModel: jest.fn(actual.getCardModel) }
})

const timesDrawn = () => jest.mocked(getCardModel).mock.calls.length
/** What is drawn on the card is read out as one label, so its parts are hidden from screen readers. */
const HIDDEN = { includeHiddenElements: true }

const PHOTO = 'https://res.cloudinary.com/souqone/image/upload/v1/cars/camry.jpg'
const row = {
  id: 'car-1',
  title: 'تويوتا كامري',
  dealType: 'SALE',
  price: 8500,
  isPriceNegotiable: true,
  condition: 'USED',
  year: 2021,
  mileage: 64000,
  transmission: 'AUTOMATIC',
  governorateRef: { nameAr: 'مسقط' },
  wilayaRef: { nameAr: 'السيب' },
  images: [{ url: PHOTO }, { url: 'https://img.example.com/2.jpg' }],
  createdAt: new Date().toISOString(),
  user: { id: 'seller-1', displayName: 'أحمد الهنائي', isVerified: true },
}
const item = (changes: object = {}) => mapListingToCard({ ...row, ...changes })

let client: QueryClient
const card = (shown: UnifiedCardItem, onPress: () => void = () => undefined) => (
  <QueryClientProvider client={client}>
    <ListingCard item={shown} onPress={onPress} />
  </QueryClientProvider>
)

/** Draws the card and waits for the viewer's favourites, as the open app has them. */
async function show(shown: UnifiedCardItem, onPress?: () => void) {
  const view = await render(card(shown, onPress))
  await act(async () => undefined)
  return view
}

async function showSmall() {
  await render(
    <QueryClientProvider client={client}>
      <ListingCard item={item()} onPress={() => undefined} size="small" />
    </QueryClientProvider>,
  )
  await act(async () => undefined)
}

const signInAs = (id: string) =>
  useAuthStore.setState({ user: { id } as ReturnType<typeof useAuthStore.getState>['user'], isLoggedIn: true })

beforeEach(() => {
  jest.clearAllMocks()
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  jest.mocked(favoritesApi.ids).mockResolvedValue({ data: [] } as never)
  signInAs('viewer-1')
})
afterEach(() => client.clear())

describe('ListingCard', () => {
  it("shows the listing's photo, mark, price, name, facts, seller and place", async () => {
    await show(item())

    expect(screen.getByTestId('card-photo', HIDDEN).props.source.uri).toContain('/w_800,f_auto,q_auto/v1/cars/camry.jpg')
    for (const text of ['2', 'مستعمل', '8,500 ر.ع', 'قابل للتفاوض', 'تويوتا كامري', '64 ألف كم', 'أحمد الهنائي', 'مسقط، السيب']) {
      expect(screen.getByText(text, HIDDEN)).toBeTruthy()
    }
    expect(screen.queryByTestId('card-status', HIDDEN)).toBeNull()
  })

  it('is one button for a screen reader, with the heart, share and chat beside it', async () => {
    await show(item())

    expect(screen.getAllByRole('button').map((button) => button.props.accessibilityLabel)).toEqual([
      'تويوتا كامري، 8,500 ر.ع، قابل للتفاوض، مسقط، السيب',
      'مشاركة الإعلان',
      'محادثة',
      'إضافة إلى المفضلة',
    ])
  })

  it('opens the listing from anywhere on the card, and its own buttons do not', async () => {
    const onPress = jest.fn()
    jest.spyOn(Share, 'share').mockResolvedValue({ action: 'dismissedAction', activityType: undefined })
    await show(item(), onPress)

    await fireEvent.press(screen.getByTestId('card-share'))
    expect(Share.share).toHaveBeenCalledWith({ message: expect.stringContaining('/s/car/car-1') })
    expect(onPress).not.toHaveBeenCalled()

    await fireEvent.press(screen.getByTestId('listing-card-open'))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('small: a lighter photo, the price, the name, two facts and the place alone', async () => {
    await showSmall()

    expect(screen.getByTestId('card-photo', HIDDEN).props.source.uri).toContain('/w_600,f_auto,q_auto/')
    for (const text of ['مستعمل', '8,500 ر.ع', 'تويوتا كامري', '2021 · 64 ألف كم', 'مسقط، السيب']) {
      expect(screen.getByText(text, HIDDEN)).toBeTruthy()
    }
    expect(screen.queryByTestId('card-photo-count', HIDDEN)).toBeNull()
    expect(screen.getAllByRole('button').map((button) => button.props.accessibilityLabel)).toEqual([
      'تويوتا كامري، 8,500 ر.ع، قابل للتفاوض، مسقط، السيب',
      'إضافة إلى المفضلة',
    ])
  })

  it('small: a smaller heart, still pressed 44 wide', async () => {
    await showSmall()
    const { style, hitSlop } = screen.getByTestId('card-favorite').props
    const { width } = StyleSheet.flatten(style)
    expect([width, width + 2 * hitSlop]).toEqual([32, 44])
  })

  it('shows the section icon and no count when there is no photo', async () => {
    await show(item({ images: [] }))
    expect(screen.getByTestId('card-photo-placeholder', HIDDEN)).toBeTruthy()
    expect(screen.queryByTestId('card-photo-count', HIDDEN)).toBeNull()
  })

  it('shows the icon for a photo that fails, and the next listing its own photo', async () => {
    const view = await show(item())
    await fireEvent(screen.getByTestId('card-photo', HIDDEN), 'error')
    expect(screen.getByTestId('card-photo-placeholder', HIDDEN)).toBeTruthy()

    await view.rerender(card(item({ id: 'car-2', images: [{ url: 'https://img.example.com/2.jpg' }] })))
    expect(screen.getByTestId('card-photo', HIDDEN).props.source.uri).toBe('https://img.example.com/2.jpg')
  })

  it('leaves out the facts row, the seller and the place it does not know', async () => {
    await show(mapListingToCard({ id: 'car-3', title: 'سيارة' }))
    for (const id of ['card-specs', 'card-seller-name', 'card-place', 'card-mark']) {
      expect(screen.queryByTestId(id, HIDDEN)).toBeNull()
    }
    expect(screen.getByTestId('card-share')).toBeTruthy()
  })

  it.each([
    ['SOLD', 'مباع'],
    ['ARCHIVED', 'مؤرشف'],
  ])('says so on the photo and to a screen reader when the listing is %s', async (status, label) => {
    await show(item({ status }))
    expect(screen.getByTestId('card-status', HIDDEN)).toHaveTextContent(label)
    expect(screen.getByRole('button', { name: new RegExp(`${label}$`) })).toBeTruthy()
  })

  it('has no heart and no chat on the viewer’s own listing', async () => {
    signInAs('seller-1')
    await show(item())
    expect(screen.queryByTestId('card-favorite')).toBeNull()
    expect(screen.queryByTestId('listing-card-quick-chat')).toBeNull()
    expect(screen.getByTestId('card-share')).toBeTruthy()
  })
})

describe('how often a card is drawn', () => {
  it('stays as it is when its list draws again with the same listing', async () => {
    const shown = item()
    const onPress = () => undefined
    const view = await show(shown, onPress)
    expect(timesDrawn()).toBe(1)

    await view.rerender(card(shown, onPress))
    expect(timesDrawn()).toBe(1)
  })

  it('draws the heart again on a tap, and not the card', async () => {
    jest.mocked(favoritesApi.add).mockResolvedValue({ data: { favorited: true } } as never)
    await show(item())
    jest.mocked(favoritesApi.ids).mockResolvedValue({ data: ['LISTING:car-1'] } as never)
    const drawn = timesDrawn()

    await fireEvent.press(screen.getByTestId('card-favorite'))

    await waitFor(() => expect(screen.getByRole('button', { name: 'إزالة من المفضلة' })).toBeTruthy())
    expect(timesDrawn()).toBe(drawn)
  })
})
