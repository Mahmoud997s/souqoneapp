import React from 'react'
import { render } from '@testing-library/react-native'
import { ListingCardBase, type ListingCardBadge } from '../ListingCardBase'
import { CARD_BADGE_PRIORITY, pickPrimaryBadge } from '../listingCardBadges'
import { useAuthStore } from '../../../store/authStore'

jest.mock('expo-image', () => {
  const { View } = require('react-native')
  return { Image: (p: any) => <View testID={p.testID} /> }
})
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))
jest.mock('../../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, isBusy: false, toggle: jest.fn() }),
}))

const badge = (key: string): ListingCardBadge => ({ key, label: `label-${key}`, backgroundColor: 'x' })
const pills = [
  { key: 'year', label: '2021' },
  { key: 'km', label: '40,000 كم' },
  { key: 'gear', label: 'أوتوماتيك' },
]

const props = (over: Record<string, unknown> = {}) =>
  ({
    item: { id: 'l-1', sellerId: 'seller-1', createdAt: '2026-12-13T08:00:00.000Z' },
    title: 'تويوتا لاندكروزر',
    priceLabel: '12,500 ر.ع',
    location: 'مسقط',
    displayImages: ['https://img/1.jpg', 'https://img/2.jpg'],
    pills,
    badges: [badge('used'), badge('premium'), badge('rental')],
    favoriteType: 'LISTING',
    onPress: jest.fn(),
    ...over,
  }) as any

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'viewer-1' } as never })
})

describe('pickPrimaryBadge', () => {
  it('keeps the most important badge by the one priority list', () => {
    expect(pickPrimaryBadge([badge('used'), badge('rental'), badge('premium')])?.key).toBe('premium')
    expect(pickPrimaryBadge([badge('new'), badge('driver')])?.key).toBe('driver')
    expect(CARD_BADGE_PRIORITY[0]).toBe('premium')
  })

  it('ranks an unknown badge last and keeps the card order on a tie, and gives none for none', () => {
    expect(pickPrimaryBadge([badge('mystery'), badge('used')])?.key).toBe('used')
    expect(pickPrimaryBadge([badge('a'), badge('b')])?.key).toBe('a')
    expect(pickPrimaryBadge([])).toBeNull()
  })
})

describe.each(['small', 'micro'] as const)('ListingCardBase variant %s', (variant) => {
  it('draws the compact card with one badge, no pills and no share button', async () => {
    const r = await render(<ListingCardBase {...props({ variant })} />)
    expect(r.getByTestId(`listing-card-${variant}`)).toBeTruthy()
    expect(r.getByTestId('listing-card-badge-premium')).toBeTruthy()
    expect(r.queryByTestId('listing-card-badge-rental')).toBeNull()
    expect(r.queryByTestId('listing-card-badge-used')).toBeNull()
    expect(r.queryByText('أوتوماتيك')).toBeNull()
    expect(r.queryByLabelText(/مشاركة/)).toBeNull()
    expect(r.getByTestId('listing-card-price')).toBeTruthy()
  })

  it('with no photo shows the placeholder above the price, not over it', async () => {
    const r = await render(<ListingCardBase {...props({ variant, displayImages: [] })} />)
    expect(r.getByTestId('listing-card-compact-placeholder')).toBeTruthy()
    expect(r.queryByTestId('listing-card-compact-shade')).toBeNull()
    expect(r.queryByTestId('card-image-count-badge')).toBeNull()
  })
})

describe('small card', () => {
  it('shows two facts in one line, the place, and the heart', async () => {
    const r = await render(<ListingCardBase {...props({ variant: 'small' })} />)
    expect(r.getByTestId('listing-card-facts')).toBeTruthy()
    expect(r.getByText(/2021 · 40,000 كم/)).toBeTruthy()
    expect(r.getByText('مسقط')).toBeTruthy()
    expect(r.getByTestId('listing-card-favorite')).toBeTruthy()
  })

  it('hides the heart on your own ad', async () => {
    useAuthStore.setState({ user: { id: 'seller-1' } as never })
    const r = await render(<ListingCardBase {...props({ variant: 'small', item: { id: 'l-1', isOwn: true } })} />)
    expect(r.queryByTestId('listing-card-favorite')).toBeNull()
  })

  it('shows the new-condition dot only when the ad is new', async () => {
    const used = await render(<ListingCardBase {...props({ variant: 'small' })} />)
    expect(used.queryByTestId('listing-card-new-dot')).toBeNull()
    const fresh = await render(<ListingCardBase {...props({ variant: 'small', badges: [badge('new')] })} />)
    expect(fresh.getByTestId('listing-card-new-dot')).toBeTruthy()
  })
})

describe('micro card', () => {
  it('has no heart, and shows the place only when the strip asks for it', async () => {
    const plain = await render(<ListingCardBase {...props({ variant: 'micro' })} />)
    expect(plain.queryByTestId('listing-card-favorite')).toBeNull()
    expect(plain.queryByTestId('listing-card-location-row')).toBeNull()
    const nearby = await render(<ListingCardBase {...props({ variant: 'micro', showLocation: true })} />)
    expect(nearby.getByTestId('listing-card-location-row')).toBeTruthy()
  })
})
