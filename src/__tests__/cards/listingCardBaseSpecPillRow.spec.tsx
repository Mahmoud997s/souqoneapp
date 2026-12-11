/**
 * The pill row in ListingCardBase (his pick on Dec 11, after the row looked crowded on his phone):
 * - at most CARD_SPEC_PILL_LIMIT (3) spec pills, no "+N" pill;
 * - each pill as wide as its words, with no icon inside;
 * - never "..." in a pill: one line of fixed height that hides what does not fit (it wraps out of
 *   view), so the card height stays the same;
 * - the driver / operating contract mark is no longer a pill (it is on the photo).
 */
import React from 'react'
import { AccessibilityInfo, Platform } from 'react-native'
import { render, act, cleanup, within } from '@testing-library/react-native'
import { ListingCardBase, type ListingCardPill } from '../../components/ui/ListingCardBase'
import { CARD_SPEC_PILL_LIMIT, CardSystem } from '../../constants/cardSystem'
import { StyleSheet } from 'react-native'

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

const spec = (key: string): ListingCardPill => ({ key, label: `label-${key}` })
const item = { id: 'row-1', images: [] as string[], title: 'عنوان', price: 10, currency: 'OMR', status: 'ACTIVE' }
const originalOS = Platform.OS

async function renderCard(pills: ListingCardPill[], extra: { maxChips?: number; compactBody?: boolean } = {}) {
  const view = await render(
    <ListingCardBase item={item} title="عنوان" priceLabel="10 ر.ع" onPress={jest.fn()} pills={pills} {...extra} />,
  )
  await act(async () => {})
  return view
}

async function shownPillKeys(pills: ListingCardPill[], maxChips?: number): Promise<string[]> {
  const view = await renderCard(pills, { maxChips })
  return view
    .queryAllByTestId(/^listing-card-pill-wrap-/)
    .map((node) => String(node.props.testID).replace('listing-card-pill-wrap-', ''))
}

const flat = (style: unknown) => StyleSheet.flatten(style as never) as Record<string, unknown>

describe('ListingCardBase pill row', () => {
  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'ios' })
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false)
  })
  afterEach(async () => {
    await cleanup()
    jest.restoreAllMocks()
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOS })
  })

  it('the limit is 3', () => {
    expect(CARD_SPEC_PILL_LIMIT).toBe(3)
  })

  it('shows at most 3 spec pills by default and no "+N" pill', async () => {
    const keys = await shownPillKeys(['a', 'b', 'c', 'd', 'e'].map(spec))
    expect(keys).toEqual(['a', 'b', 'c'])
    expect(keys).not.toContain('remaining')
  })

  it('shows fewer pills when there are fewer, with no gap filler', async () => {
    expect(await shownPillKeys([spec('a'), spec('b')])).toEqual(['a', 'b'])
  })

  it('draws no icon inside a pill, even for a pill that still names one', async () => {
    const withIcon = { ...spec('a'), iconName: 'calendar-outline' } as ListingCardPill
    const view = await renderCard([withIcon, spec('b')])
    const wraps = view.queryAllByTestId(/^listing-card-pill-wrap-/)
    expect(wraps).toHaveLength(2)
    for (const wrap of wraps) {
      expect(within(wrap).queryAllByTestId(/^(m-)?icon-/)).toHaveLength(0)
    }
  })

  it('each pill is as wide as its words and never cut with "..."', async () => {
    const view = await renderCard(['a', 'b', 'c'].map(spec))
    const wraps = view.queryAllByTestId(/^listing-card-pill-wrap-/)
    expect(wraps).toHaveLength(3)
    for (const [index, wrap] of wraps.entries()) {
      expect(flat(wrap.props.style).flexShrink).toBe(0)
      const label = within(wrap).getByText(`label-${['a', 'b', 'c'][index]}`)
      expect(label.props.numberOfLines).toBe(1)
      expect(label.props.ellipsizeMode).toBe('clip')
    }
  })

  it.each([
    [false, 23],
    [true, 22],
  ])('compact %p: one line of fixed height (%p) that hides pills that do not fit', async (compactBody, height) => {
    const view = await renderCard(['a', 'b', 'c'].map(spec), { compactBody })
    const row = flat(view.getByTestId('listing-card-pill-row').props.style)
    expect(row.flexWrap).toBe('wrap')
    expect(row.overflow).toBe('hidden')
    expect(row.height).toBe(height)
    // The same height as one pill: padding top and bottom, a 1pt border each side, one text line.
    const padV = compactBody ? 2 : 2.5
    expect(height).toBe(padV * 2 + 2 + CardSystem.typography.pillText.lineHeight)
  })

  it('a card with no pills keeps no empty pill line', async () => {
    const view = await renderCard([])
    expect(flat(view.getByTestId('listing-card-pill-row').props.style).height).toBeUndefined()
  })
})
