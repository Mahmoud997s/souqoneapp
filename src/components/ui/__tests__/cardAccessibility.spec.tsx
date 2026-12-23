import React from 'react'
import { render } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ListingCardBase } from '../ListingCardBase'
import { ListingCardCompact } from '../ListingCardCompact'
import { CardSystem } from '../../../constants/cardSystem'
import { useAuthStore } from '../../../store/authStore'
import {
  CARD_SHARE_LABEL,
  cardFavoriteLabel,
  listingCardAccessibilityLabel,
} from '../../../utils/cardAccessibility'

jest.mock('expo-image', () => ({ Image: () => <></> }))
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  router: { push: jest.fn() },
}))
jest.mock('../../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: jest.fn(() => ({ isFavorite: false, isBusy: false, toggle: jest.fn() })),
}))

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
)

const item = { id: 'car-1', images: [] as string[], title: 'تويوتا كامري 2022', user: { id: 'someone-else' } }

describe('listingCardAccessibilityLabel (plan G6)', () => {
  it('reads title, price and place, in that order', () => {
    expect(listingCardAccessibilityLabel({ title: 'كامري', priceLabel: '5,000 ر.ع', place: 'مسقط، السيب' })).toBe(
      'كامري، 5,000 ر.ع، مسقط، السيب',
    )
  })

  it('reads "قابل للتفاوض" after the price when the card shows it', () => {
    expect(listingCardAccessibilityLabel({ title: 'كامري', priceLabel: '5,000 ر.ع', negotiable: true, place: 'مسقط' })).toBe(
      'كامري، 5,000 ر.ع، قابل للتفاوض، مسقط',
    )
  })

  it('leaves out an empty place and adds the status that ended it at the end', () => {
    expect(listingCardAccessibilityLabel({ title: 'كامري', priceLabel: '5,000 ر.ع', place: '  ', status: 'مباع' })).toBe(
      'كامري، 5,000 ر.ع، مباع',
    )
  })

  it('names the favorite button by what it will do', () => {
    expect(cardFavoriteLabel(false)).toBe('إضافة إلى المفضلة')
    expect(cardFavoriteLabel(true)).toBe('إزالة من المفضلة')
  })
})

describe('cards under VoiceOver and large text (plan G6)', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { id: 'viewer-1' } as any, isLoggedIn: true, isGuest: false })
  })

  it('the large card is one stop that reads title, price and place, and its icon buttons have names', async () => {
    const screen = await render(
      <ListingCardBase item={item} title="تويوتا كامري 2022" onPress={jest.fn()} priceLabel="5,000 ر.ع" location="مسقط، السيب" />,
      { wrapper },
    )
    const details = screen.getByTestId('listing-card-details')
    expect(details.props.accessibilityLabel).toBe('تويوتا كامري 2022، 5,000 ر.ع، مسقط، السيب')
    expect(details.props.accessibilityRole).toBe('button')
    expect(screen.getByTestId('listing-card-share').props.accessibilityLabel).toBe(CARD_SHARE_LABEL)
    expect(screen.getByTestId('listing-card-favorite').props.accessibilityLabel).toBe('إضافة إلى المفضلة')
    // The price and place on the photo are already in the label, so VoiceOver skips them there.
    const info = screen.getByTestId('listing-card-image-info', { includeHiddenElements: true })
    expect(info.props.accessibilityElementsHidden).toBe(true)
    expect(info.props.importantForAccessibility).toBe('no-hide-descendants')
  })

  it('the small card reads its place too', async () => {
    const screen = await render(
      <ListingCardCompact item={item} title="كامري" onPress={jest.fn()} priceLabel="5,000 ر.ع" location="صحار" variant="small" />,
      { wrapper },
    )
    expect(screen.getByTestId('listing-card-small').props.accessibilityLabel).toBe('كامري، 5,000 ر.ع، صحار')
  })

  it('every text on both cards stops growing at the card cap', async () => {
    const big = await render(
      <ListingCardBase item={item} title="كامري" onPress={jest.fn()} priceLabel="5,000 ر.ع" location="مسقط" />,
      { wrapper },
    )
    const small = await render(
      <ListingCardCompact item={item} title="كامري" onPress={jest.fn()} priceLabel="5,000 ر.ع" location="صحار" variant="small" />,
      { wrapper },
    )
    for (const screen of [big, small]) {
      const texts = screen.getAllByText(/./, { includeHiddenElements: true })
      expect(texts.length).toBeGreaterThan(0)
      // Icons never scale (allowFontScaling false); every word does, up to the cap.
      const uncapped = texts
        .filter((t) => t.props.allowFontScaling !== false)
        .filter((t) => t.props.maxFontSizeMultiplier !== CardSystem.maxFontScale)
        .map((t) => JSON.stringify(t.props.children))
      expect(uncapped).toEqual([])
    }
  })
})
