import React from 'react'
import { Share, StyleSheet } from 'react-native'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { favoritesApi } from '../../../api/favorites'
import { FAVORITE_IDS_QUERY_KEY } from '../../../features/favorites/useFavoriteIds'
import { useAuthStore } from '../../../store/authStore'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { mapBusToCard, mapEquipmentToCard, mapListingToCard, mapPartToCard, mapServiceToCard } from '../../../utils/mappers'
import { CardSystem } from '../../../constants/cardSystem'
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

async function showQuickPick(changes: object = {}) {
  await render(
    <QueryClientProvider client={client}>
      <ListingCard item={item(changes)} onPress={() => undefined} size="featured" isQuickPick />
    </QueryClientProvider>,
  )
  await act(async () => undefined)
}

async function showSized(size: 'row' | 'featured' | 'small', changes: object = {}) {
  await render(
    <QueryClientProvider client={client}>
      <ListingCard item={item(changes)} onPress={() => undefined} size={size} />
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
      'محادثة',
      'مشاركة الإعلان',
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
    await showSized('small')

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

  it('large: share stands beside the heart, and neither takes the other’s touches', async () => {
    await show(item())
    const reach = (id: string) => {
      const { style, hitSlop } = screen.getByTestId(id).props
      const { top, end, width } = StyleSheet.flatten(style)
      return { top, from: end - hitSlop, to: end + width + hitSlop }
    }
    expect(reach('card-favorite')).toEqual({ top: 12, from: 8, to: 52 })
    expect(reach('card-share')).toEqual({ top: 12, from: 52, to: 96 })
  })

  it.each([
    ['small', 32],
    ['row', 32],
    ['featured', 36],
  ] as const)('%s: a heart %i wide, still pressed 44 wide', async (size, width) => {
    await showSized(size)
    const { style, hitSlop } = screen.getByTestId('card-favorite').props
    expect(StyleSheet.flatten(style).width).toBe(width)
    expect(width + 2 * hitSlop).toBe(44)
  })

  it.each([
    ['تويوتا كامري', '2021'],
    ['تويوتا كامري 2021', '64 ألف كم'],
  ])('row: a card named «%s» says the place and %s', async (title, fact) => {
    await showSized('row', { title })
    const lastRow = within(screen.getByTestId('card-row-place', HIDDEN))
    expect(lastRow.getByText('مسقط، السيب', HIDDEN)).toBeTruthy()
    expect(lastRow.getByText(fact, HIDDEN)).toBeTruthy()
  })

  it('quick pick: says that it is one in the place of its own mark', async () => {
    await showQuickPick()
    expect(screen.getByText('اختيار سريع', HIDDEN)).toBeTruthy()
    expect(screen.queryByText('مستعمل', HIDDEN)).toBeNull()
  })

  it('quick pick: has no light over the photo where no page moves one', async () => {
    await showQuickPick()
    expect(screen.getByTestId('card-featured-edge-light')).toBeTruthy()
    expect(screen.queryByTestId('card-featured-glow', HIDDEN)).toBeNull()
  })

  it('quick pick: never offers a listing someone is looking for', async () => {
    await showQuickPick({ dealType: 'WANTED' })
    expect(screen.getByText('مطلوب', HIDDEN)).toBeTruthy()
    expect(screen.queryByText('اختيار سريع', HIDDEN)).toBeNull()
  })

  it('stops growing its words with the font of the phone at one size', async () => {
    await show(item())
    // Icons never grow; every word does, up to the cap.
    const words = screen.getAllByText(/./, HIDDEN).filter(({ props }) => props.allowFontScaling !== false)
    const caps = new Set(words.map(({ props }) => props.maxFontSizeMultiplier))
    expect([...caps]).toEqual([CardSystem.maxFontScale])
  })

  it.each([
    ['the server counted, more than it sent', { _count: { images: 7 } }, '7'],
    ['of the photos it was given', {}, '2'],
  ])('says the number %s', async (_case, changes, count) => {
    await show(item(changes))
    expect(screen.getByTestId('card-photo-count', HIDDEN)).toHaveTextContent(count, { exact: false })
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
  })

  it('has share in the heart’s corner on the viewer’s own listing', async () => {
    signInAs('seller-1')
    await show(item())
    expect(StyleSheet.flatten(screen.getByTestId('card-share').props.style).end).toBe(12)
  })
})

describe('the heart', () => {
  it.each([
    ['LISTING', mapListingToCard],
    ['BUS_LISTING', mapBusToCard],
    ['EQUIPMENT_LISTING', mapEquipmentToCard],
    ['SPARE_PART', mapPartToCard],
    ['CAR_SERVICE', mapServiceToCard],
  ])('saves a %s as one', async (type, toItem) => {
    jest.mocked(favoritesApi.add).mockResolvedValue({ data: { favorited: true } } as never)
    await show(toItem({ id: 'id-1', title: 'إعلان' }))
    await fireEvent.press(screen.getByTestId('card-favorite'))
    expect(favoritesApi.add).toHaveBeenCalledWith(type, 'id-1')
  })

  it('is full from the first draw when the favourites already hold the listing', async () => {
    client.setQueryData(FAVORITE_IDS_QUERY_KEY, new Set(['LISTING:car-1']))
    await render(card(item()))
    expect(screen.getByRole('button', { name: 'إزالة من المفضلة' })).toBeTruthy()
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
