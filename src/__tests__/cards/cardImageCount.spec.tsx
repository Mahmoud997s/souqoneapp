import React from 'react'
import { render } from '@testing-library/react-native'
import { CarCard } from '../../components/cars/CarCard'
import { mapListingToCard } from '../../utils/mappers'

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

/** A raw cars list row, as cars browse, cars landing and cars search pass it to CarCard (no `raw`). */
const rawRow = (extra: Record<string, unknown>) => ({
  id: 'r1', title: 'تويوتا لاندكروزر', price: 12500, currency: 'OMR', listingType: 'SALE', ...extra,
})

async function badgeText(item: Record<string, unknown>): Promise<string | null> {
  const view = await render(<CarCard item={item as never} onPress={jest.fn()} fullWidth disableImageSwipe />)
  const badge = view.queryByTestId('card-image-count-badge')
  if (!badge) return null
  return view.getAllByText(/^\d+$/).map((node) => String(node.props.children)).join(',')
}

describe('Card photo count uses the server total for raw rows', () => {
  it('raw row: shows `_count.images`, not the number of images the list sent', async () => {
    expect(await badgeText(rawRow({ images: apiImages(3), _count: { images: 7 } }))).toBe('7')
  })

  it('raw row: an explicit `imageCount` still wins over `_count.images`', async () => {
    expect(await badgeText(rawRow({ images: apiImages(3), imageCount: 5, _count: { images: 7 } }))).toBe('5')
  })

  it('raw row without `_count`: falls back to the images it has', async () => {
    expect(await badgeText(rawRow({ images: apiImages(3) }))).toBe('3')
  })

  it('mapped item: unchanged, the mapper already reads `_count.images`', async () => {
    const mapped = mapListingToCard(rawRow({ images: apiImages(3), _count: { images: 7 } }))
    expect(await badgeText(mapped as unknown as Record<string, unknown>)).toBe('7')
  })
})
