import React from 'react'
import { configure, render } from '@testing-library/react-native'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { formatLocation, mapBusToCard, mapListingToCard } from '../../utils/mappers'
import { getListingLocationText } from '../../utils/listingLocation'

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

/** A server row with a governorate (code or Arabic name) and a city, and no governorateRef/wilayaRef. */
const row = (governorate: string, city: string) => ({
  id: 'r1', title: 'إعلان', price: 12500, currency: 'OMR', listingType: 'SALE', governorate, city,
})

const LOCATION = /^(مسقط|مطرح)/

async function shownLocation(card: React.ReactElement): Promise<string[]> {
  const view = await render(card)
  return view.queryAllByText(LOCATION).map((node) => String(node.props.children))
}

describe('A card shows the governorate and the city once', () => {
  it.each([
    ['governorate code', 'OM_MUS'],
    ['Arabic governorate', 'مسقط'],
  ])('mapped car card, %s + city', async (_label, governorate) => {
    const item = mapListingToCard(row(governorate, 'مطرح'))
    expect(await shownLocation(<CarCard item={item} onPress={jest.fn()} fullWidth disableImageSwipe />)).toEqual(['مسقط، مطرح'])
  })

  it.each([
    ['governorate code', 'OM_MUS'],
    ['Arabic governorate', 'مسقط'],
  ])('mapped bus card, %s + city', async (_label, governorate) => {
    const item = mapBusToCard(row(governorate, 'مطرح'))
    expect(await shownLocation(<BusCard item={item} onPress={jest.fn()} fullWidth disableImageSwipe />)).toEqual(['مسقط، مطرح'])
  })

  it('a mapped item resolves to the label its mapper built', () => {
    const item = mapListingToCard(row('OM_MUS', 'مطرح'))
    expect(getListingLocationText(item)).toBe(item.governorate)
  })

  it('a raw row with no mapping keeps resolving from its own fields', () => {
    expect(getListingLocationText(row('OM_MUS', 'مطرح'))).toBe('مسقط، مطرح')
  })
})

describe('formatLocation with governorateRef/wilayaRef', () => {
  it('a wilaya named like its governorate is shown once', () => {
    expect(formatLocation({ governorateRef: { nameAr: 'مسقط' }, wilayaRef: { nameAr: 'مسقط' } })).toBe('مسقط')
  })

  it('governorate and a different wilaya are joined', () => {
    expect(formatLocation({ governorateRef: { nameAr: 'مسقط' }, wilayaRef: { nameAr: 'مطرح' } })).toBe('مسقط، مطرح')
  })

  it('a governorateRef with no name shows the wilaya alone, never "undefined"', () => {
    expect(formatLocation({ governorateRef: { id: 'g1' }, wilayaRef: { nameAr: 'مطرح' } })).toBe('مطرح')
  })
})
