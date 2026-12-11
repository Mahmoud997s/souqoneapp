import React from 'react'
import { render } from '@testing-library/react-native'
import { EquipCard } from '../../components/cards/EquipCard'
import { EQUIPMENT_CONDITIONS } from '../../constants/equipment'
import { mapEquipmentToCard } from '../../utils/mappers'
import * as equipmentMappers from '../../utils/equipment-mappers'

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
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn(), isBusy: false }),
}))
jest.mock('../../store/authStore', () => ({ useAuthStore: () => ({ user: null }) }))

const { getEquipmentConditionLabel } = equipmentMappers

/** Short words that keep the meaning of the form option the seller picked. */
const expected: Record<string, string> = {
  NEW: 'جديدة',
  LIKE_NEW: 'شبه جديدة',
  USED: 'مستعملة',
  GOOD: 'تحتاج صيانة بسيطة',
  FAIR: 'حالة متوسطة',
  POOR: 'للصيانة أو قطع غيار',
}

const rentRow = (condition: string) => ({
  id: 'e1',
  title: 'حفار',
  price: 50,
  currency: 'OMR',
  listingType: 'EQUIPMENT_RENT',
  condition,
})

async function shownTexts(card: React.ReactElement): Promise<string[]> {
  const view = await render(card)
  return view.queryAllByText(/./).map((node) => String(node.props.children))
}

describe('equipment condition words follow the form', () => {
  it('every condition the form offers has a short word, never the code', () => {
    for (const option of EQUIPMENT_CONDITIONS) {
      expect(getEquipmentConditionLabel(option.id)).toBe(expected[option.id])
    }
  })

  it('the review step says what the form said for GOOD, FAIR and POOR; the card mapper keeps the code for the card to word', () => {
    for (const code of ['GOOD', 'FAIR', 'POOR']) {
      expect(getEquipmentConditionLabel(code)).toBe(expected[code])
      expect(mapEquipmentToCard(rentRow(code)).condition).toBe(code)
    }
  })

  it('GOOD is never called "in good condition", since the form means it needs minor maintenance', () => {
    expect(getEquipmentConditionLabel('GOOD')).not.toBe('بحالة جيدة')
  })

  it('no condition and an unknown code keep their old results', () => {
    expect(getEquipmentConditionLabel(undefined)).toBe('غير محدد')
    expect(getEquipmentConditionLabel('')).toBe('غير محدد')
    expect(getEquipmentConditionLabel('SOMETHING_ELSE')).toBe('SOMETHING_ELSE')
    expect(getEquipmentConditionLabel('toString')).toBe('toString')
  })

  it('there is one short condition table: the mappers module keeps none of its own', () => {
    expect((equipmentMappers as Record<string, unknown>).EQUIPMENT_CONDITIONS).toBeUndefined()
  })

  // Stage 4: the equipment pill row is type, make, model, year (Mahmoud's pick, Dec 11), so a rent card
  // no longer shows a condition word. It must still never show the raw code. The word stays on the
  // review step and the detail page (getEquipmentConditionLabel above).
  it.each(['GOOD', 'FAIR', 'POOR'])('a rent card never shows the code %s, and no longer shows its word', async (code) => {
    const shown = await shownTexts(
      <EquipCard item={mapEquipmentToCard(rentRow(code))} onPress={jest.fn()} fullWidth disableImageSwipe />,
    )
    expect(shown).not.toContain(code)
    expect(shown).not.toContain(expected[code])
  })
})
