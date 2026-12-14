import React from 'react'
import { configure, render } from '@testing-library/react-native'
import { CarCard } from '../../components/cars/CarCard'
import { mapListingToCard } from '../../utils/mappers'

// These checks read what the card draws on its photo. VoiceOver skips that part,
// because the card's own label already reads it (plan G6), so look in hidden parts too.
configure({ defaultIncludeHiddenElements: true })

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  router: { push: jest.fn(), back: jest.fn() },
}))

jest.mock('expo-image', () => {
  const ReactLib = require('react')
  const { View } = require('react-native')
  return { Image: (props: object) => ReactLib.createElement(View, { testID: 'mock-expo-image', ...props }) }
})

jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View } = require('react-native')
  return { BlurView: (props: object) => ReactLib.createElement(View, { testID: 'mock-blur-view', ...props }) }
})

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
    MaterialCommunityIcons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
  }
})

jest.mock('../../hooks/useCars', () => ({ useBrands: () => ({ data: [] }) }))
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn(), isBusy: false }),
}))
jest.mock('../../store/authStore', () => ({ useAuthStore: () => ({ user: null }) }))

const apiImages = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `i${i}`, url: `https://img.test/${i}.jpg`, order: i }))

/** A cars list row; every list hook maps it with `mapListingToCard` before CarCard shows it. */
const rawRow = (extra: Record<string, unknown>) => ({
  id: 'r1', title: 'تويوتا لاندكروزر', price: 12500, currency: 'OMR', listingType: 'SALE', ...extra,
})

const mapped = (row: Record<string, unknown>) => mapListingToCard(row) as unknown as Record<string, unknown>

async function badgeText(item: Record<string, unknown>): Promise<string | null> {
  const view = await render(<CarCard item={item as never} onPress={jest.fn()} fullWidth disableImageSwipe />)
  const badge = view.queryByTestId('card-image-count-badge')
  if (!badge) return null
  return view.getAllByText(/^\d+$/).map((node) => String(node.props.children)).join(',')
}

describe('Card photo count uses the server total of the row', () => {
  it('shows `_count.images`, not the number of images the list sent', async () => {
    expect(await badgeText(mapped(rawRow({ images: apiImages(3), _count: { images: 7 } })))).toBe('7')
  })

  it('an explicit `imageCount` still wins over `_count.images`', async () => {
    expect(await badgeText(mapped(rawRow({ images: apiImages(3), imageCount: 5, _count: { images: 7 } })))).toBe('5')
  })

  it('without `_count`: falls back to the images it has', async () => {
    expect(await badgeText(mapped(rawRow({ images: apiImages(3) })))).toBe('3')
  })

  it('the card reads the mapped count, not the row total kept on `raw`', async () => {
    const item = mapped(rawRow({ images: apiImages(3) }))
    const withRowTotal = { ...item, raw: { ...(item.raw as object), _count: { images: 7 } } }
    expect(await badgeText(withRowTotal)).toBe('3')
  })
})
