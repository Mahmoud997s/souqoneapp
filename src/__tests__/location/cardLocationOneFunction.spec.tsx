import React from 'react'
import * as fs from 'fs'
import * as path from 'path'
import { configure, render } from '@testing-library/react-native'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { PartCard } from '../../components/parts/PartCard'
import { ServiceCard } from '../../components/services/ServiceCard'
import { OperatorCard } from '../../components/cards/OperatorCard'
import {
  formatLocation,
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'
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
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => ({ data: [] }) }))
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn(), isBusy: false }),
}))
jest.mock('../../store/authStore', () => ({ useAuthStore: () => ({ user: null }) }))

const row = (extra: Record<string, unknown>) => ({
  id: 'r1', title: 'إعلان', price: 100, currency: 'OMR', listingType: 'SALE', ...extra,
})

describe('getListingLocationText: the one card location function', () => {
  it('a mapped card shows the label its mapper built', () => {
    const item = mapListingToCard(row({ governorate: 'OM_MUS', city: 'مطرح' }))
    expect(getListingLocationText(item)).toBe('مسقط، مطرح')
    expect(getListingLocationText(item)).toBe(formatLocation(item.raw))
  })

  it('a row with no mapping is formatted with the mapper formatter', () => {
    expect(getListingLocationText(row({ governorate: 'OM_MUS', city: 'مطرح' }))).toBe('مسقط، مطرح')
    expect(
      getListingLocationText(row({ governorateRef: { nameAr: 'مسقط' }, wilayaRef: { nameAr: 'السيب' } })),
    ).toBe('مسقط، السيب')
  })

  it('a governorate that is not a string, or nothing at all, gives no location', () => {
    expect(getListingLocationText({ governorate: 5, raw: {} } as never)).toBe('')
    expect(getListingLocationText(undefined as never)).toBe('')
    expect(getListingLocationText(row({}))).toBe('')
  })

  it('an unknown location string is hidden, never shown as it came', () => {
    expect(getListingLocationText(row({ governorate: 'Atlantis', city: 'Nowhere' }))).toBe('')
  })
})

async function shownTexts(card: React.ReactElement): Promise<string[]> {
  const view = await render(card)
  return view.queryAllByText(/./).map((node) => String(node.props.children))
}

const cardCases: Array<[string, (raw: Record<string, unknown>) => React.ReactElement]> = [
  ['car', (raw) => <CarCard item={mapListingToCard(raw)} onPress={jest.fn()} fullWidth disableImageSwipe />],
  ['bus', (raw) => <BusCard item={mapBusToCard(raw)} onPress={jest.fn()} fullWidth disableImageSwipe />],
  ['equipment', (raw) => <EquipCard item={mapEquipmentToCard(raw)} onPress={jest.fn()} fullWidth disableImageSwipe />],
  ['part', (raw) => <PartCard item={mapPartToCard(raw)} onPress={jest.fn()} fullWidth disableImageSwipe />],
  ['service', (raw) => <ServiceCard item={mapServiceToCard(raw)} onPress={jest.fn()} fullWidth />],
]

describe.each(cardCases)('%s card', (_name, card) => {
  it('shows the mapped location', async () => {
    expect(await shownTexts(card(row({ governorate: 'OM_MUS', city: 'مطرح' })))).toContain('مسقط، مطرح')
  })

  it('does not show an unknown location string as it came from the server', async () => {
    const shown = await shownTexts(card(row({ governorate: 'Atlantis', city: 'Nowhere' })))
    expect(shown.some((t) => /Atlantis|Nowhere/.test(t))).toBe(false)
  })
})

describe('operator card', () => {
  it('shows the mapped location, and "سلطنة عمان" when there is none', async () => {
    const located = await shownTexts(
      <OperatorCard item={mapOperatorToCard(row({ governorate: 'OM_MUS', city: 'مطرح' }))} onPress={jest.fn()} />,
    )
    expect(located.some((t) => t.includes('مسقط، مطرح'))).toBe(true)
    const empty = await shownTexts(<OperatorCard item={mapOperatorToCard(row({}))} onPress={jest.fn()} />)
    expect(empty.some((t) => t.includes('سلطنة عمان'))).toBe(true)
  })
})

describe('no card keeps its own location code', () => {
  const root = path.resolve(__dirname, '../..')
  const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8')

  it('listingLocation.ts has one function and no fallback chain of its own', () => {
    const src = read('utils/listingLocation.ts')
    expect(src).not.toMatch(/resolveListingLocation|getCardLocation|GOVERNORATE_OPTIONS|OMAN_LOCATIONS/)
  })

  it.each([
    'components/ui/ListingCardBase.tsx',
    'components/cards/EquipCard.tsx',
    'components/parts/PartCard.tsx',
    'components/services/ServiceCard.tsx',
    'components/cards/OperatorCard.tsx',
    'components/cars/CarCard.tsx',
    'components/buses/BusCard.tsx',
  ])('%s does not build a location itself', (rel) => {
    expect(read(rel)).not.toMatch(/resolveListingLocation|getCardLocation|formatLocation/)
  })
})
