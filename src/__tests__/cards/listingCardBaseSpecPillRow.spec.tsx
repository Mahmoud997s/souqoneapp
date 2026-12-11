/**
 * Stage 4 pill row in ListingCardBase: at most CARD_SPEC_PILL_LIMIT (4) spec pills, no "+N" pill,
 * and the one extra glass pill ("مع سائق", "بيع مع عقد تشغيل") shown first and not counted.
 */
import React from 'react'
import { AccessibilityInfo, Platform } from 'react-native'
import { render, act, cleanup } from '@testing-library/react-native'
import { ListingCardBase, type ListingCardPill } from '../../components/ui/ListingCardBase'
import { CARD_SPEC_PILL_LIMIT } from '../../constants/cardSystem'

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) => ReactLib.createElement(RNView, { testID: `icon-${String(props.name)}` }),
    MaterialCommunityIcons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `m-icon-${String(props.name)}` }),
  }
})
jest.mock('expo-glass-effect', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  const Glass = (props: Record<string, unknown>) => ReactLib.createElement(RNView, { testID: 'mock-native-glass-view', ...props })
  return {
    GlassView: Glass,
    GlassContainer: Glass,
    isLiquidGlassAvailable: () => true,
    isGlassEffectAPIAvailable: () => true,
  }
})
jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return { BlurView: (props: Record<string, unknown>) => ReactLib.createElement(RNView, { testID: 'mock-blur-view', ...props }) }
})
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))
jest.mock('../../store/authStore', () => ({ useAuthStore: () => ({ user: { id: 'viewer-1' } }) }))
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn() }),
}))

const spec = (key: string): ListingCardPill => ({ key, label: `label-${key}`, iconName: 'ellipse-outline' })
const extra: ListingCardPill = { key: 'driver', label: 'مع سائق', iconName: 'person-outline', glass: true }
const item = { id: 'row-1', images: [] as string[], title: 'عنوان', price: 10, currency: 'OMR', status: 'ACTIVE' }
const originalOS = Platform.OS

async function shownPillKeys(pills: ListingCardPill[], maxChips?: number): Promise<string[]> {
  const view = await render(
    <ListingCardBase item={item} title="عنوان" priceLabel="10 ر.ع" onPress={jest.fn()} pills={pills} maxChips={maxChips} />,
  )
  await act(async () => {})
  return view
    .queryAllByTestId(/^listing-card-pill-wrap-/)
    .map((node) => String(node.props.testID).replace('listing-card-pill-wrap-', ''))
}

describe('ListingCardBase stage 4 pill row', () => {
  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'ios' })
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false)
  })
  afterEach(async () => {
    await cleanup()
    jest.restoreAllMocks()
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOS })
  })

  it('the limit is 4', () => {
    expect(CARD_SPEC_PILL_LIMIT).toBe(4)
  })

  it('shows at most 4 spec pills by default and no "+N" pill', async () => {
    const keys = await shownPillKeys(['a', 'b', 'c', 'd', 'e', 'f'].map(spec))
    expect(keys).toEqual(['a', 'b', 'c', 'd'])
    expect(keys).not.toContain('remaining')
  })

  it('puts the extra glass pill first and does not count it in the 4', async () => {
    const keys = await shownPillKeys([...['a', 'b', 'c', 'd', 'e'].map(spec), extra])
    expect(keys).toEqual(['driver', 'a', 'b', 'c', 'd'])
  })

  it('keeps the extra glass pill even when maxChips is 0', async () => {
    expect(await shownPillKeys([spec('a'), extra], 0)).toEqual(['driver'])
  })

  it('shows fewer pills when there are fewer, with no gap filler', async () => {
    expect(await shownPillKeys([spec('a'), spec('b')])).toEqual(['a', 'b'])
  })
})
