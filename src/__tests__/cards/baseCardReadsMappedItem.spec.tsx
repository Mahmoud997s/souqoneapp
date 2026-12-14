import React from 'react'
import { configure, render } from '@testing-library/react-native'
import { CarCard } from '../../components/cars/CarCard'
import {
  CardItemLike,
  getCardImages,
  getCardPriceNegotiable,
  getCardSellerVerified,
} from '../../utils/cardItemHelpers'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'
import { UnifiedCardItem } from '../../types/unified-card.types'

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

const mockToggle = jest.fn()
jest.mock('../../hooks/useCars', () => ({ useBrands: () => ({ data: [] }) }))
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: (...args: unknown[]) => {
    mockToggle(...args)
    return { isFavorite: false, toggle: jest.fn(), isBusy: false }
  },
}))
jest.mock('../../store/authStore', () => ({ useAuthStore: () => ({ user: null }) }))

/** A mapped card item whose server row disagrees with the flat fields the mapper set. */
const withRaw = (fields: Partial<UnifiedCardItem>, raw: Record<string, unknown>): CardItemLike =>
  ({ id: 'c1', title: 'x', ...fields, raw } as CardItemLike)

describe('Shared card helpers read the mapped item only', () => {
  it('images: an empty mapped list stays empty even when the row has images', () => {
    expect(getCardImages(withRaw({ images: [] }, { images: ['row.jpg'], imageUrl: 'row-url.jpg' }))).toEqual([])
  })

  it('seller badge: no mapped flag means not verified, whatever the row owner says', () => {
    expect(getCardSellerVerified(withRaw({}, { isVerified: true, user: { isVerified: true } }))).toBe(false)
  })

  it('negotiable: no mapped flag means unknown, whatever the row says', () => {
    expect(getCardPriceNegotiable(withRaw({}, { isPriceNegotiable: true }))).toBeUndefined()
  })
})

const MAPPERS = [
  ['mapListingToCard', mapListingToCard],
  ['mapBusToCard', mapBusToCard],
  ['mapEquipmentToCard', mapEquipmentToCard],
  ['mapPartToCard', mapPartToCard],
  ['mapServiceToCard', mapServiceToCard],
] as const

describe('Mappers keep a single picture when the row has no image list', () => {
  it.each(MAPPERS)('%s: imageUrl', (_name, mapper) => {
    expect(mapper({ id: 'r1', imageUrl: 'one.jpg' }).images).toEqual(['one.jpg'])
  })

  it.each(MAPPERS)('%s: image', (_name, mapper) => {
    expect(mapper({ id: 'r1', image: { url: 'obj.jpg' } }).images).toEqual(['obj.jpg'])
  })

  it.each(MAPPERS)('%s: imageUrl beats image', (_name, mapper) => {
    expect(mapper({ id: 'r1', imageUrl: 'url.jpg', image: 'image.jpg' }).images).toEqual(['url.jpg'])
  })

  it.each(MAPPERS)('%s: a list wins over the single picture', (_name, mapper) => {
    expect(mapper({ id: 'r1', images: [{ url: 'list.jpg' }], imageUrl: 'single.jpg' }).images).toEqual(['list.jpg'])
  })
})

async function renderCar(item: CardItemLike) {
  return render(<CarCard item={item as UnifiedCardItem} onPress={jest.fn()} fullWidth disableImageSwipe />)
}

describe('The base card reads the mapped item only', () => {
  beforeEach(() => mockToggle.mockClear())

  it('photo count: with no mapped count, the row total is not read', async () => {
    const view = await renderCar(withRaw({ images: ['a.jpg', 'b.jpg'] }, { _count: { images: 9 }, imageCount: 9 }))
    expect(view.queryByText('9')).toBeNull()
    expect(view.getByText('2')).toBeTruthy()
  })

  it('favorite target: the mapped id, never the row id', async () => {
    await renderCar(withRaw({ id: '', images: ['a.jpg'] }, { id: 'row-id' }))
    expect(mockToggle).toHaveBeenCalled()
    expect(mockToggle.mock.calls[0][1]).not.toBe('row-id')
  })
})
