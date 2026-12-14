import React from 'react'
import { configure, render } from '@testing-library/react-native'
import { PartCard } from '../../components/parts/PartCard'
import { mapPartToCard } from '../../utils/mappers'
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

jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => ({ data: [] }) }))
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn(), isBusy: false }),
}))
jest.mock('../../store/authStore', () => ({ useAuthStore: () => ({ user: null }) }))

/** A raw part row, as "إعلاناتي" passes it to PartCard (`item.raw`, not the mapped card). */
const rawPart = (extra: Record<string, unknown>) => ({
  id: 'p1', title: 'فلتر زيت', partName: 'فلتر زيت', price: 12, currency: 'OMR', condition: 'NEW', ...extra,
})

async function texts(item: Record<string, unknown>): Promise<string[]> {
  const view = await render(<PartCard item={item as never} onPress={jest.fn()} fullWidth disableImageSwipe />)
  return view.queryAllByText(/./).map((node) => String(node.props.children))
}

describe('A raw part row shows the location name, not the governorate code', () => {
  it.each([
    [{ governorate: 'OM_MUS', city: 'مطرح' }],
    [{ governorate: 'OM_MUS' }],
    [{ governorate: 'OM_DHO' }],
    [{ governorate: 'Muscat', city: 'Muttrah' }],
  ])('raw row %p shows the same location as the mapped card, and no code', async (location) => {
    const row = rawPart(location)
    const shown = await texts(row)
    const mapped = mapPartToCard(row).governorate
    expect(mapped).not.toBe('')
    expect(shown).toContain(mapped)
    expect(shown.some((t) => /OM[_-]|Muscat|Muttrah/.test(t))).toBe(false)
  })

  it('an unknown governorate code is hidden, not shown as a code', async () => {
    const shown = await texts(rawPart({ governorate: 'OM_XXX' }))
    expect(shown.some((t) => t.includes('OM_XXX'))).toBe(false)
  })

  it('a mapped part card keeps its mapped label', () => {
    const mapped = mapPartToCard(rawPart({ governorate: 'OM_MUS', city: 'مطرح' }))
    expect(getListingLocationText(mapped)).toBe('مسقط، مطرح')
  })
})
