import React from 'react'
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native'
import { configure, render, act, cleanup } from '@testing-library/react-native'
import { ListingCardBase, type ListingCardPill } from '../../components/ui/ListingCardBase'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { areListingCardBasePropsEqual } from '../../utils/cardMemoComparison'

// These checks read what the card draws on its photo. VoiceOver skips that part,
// because the card's own label already reads it (plan G6), so look in hidden parts too.
configure({ defaultIncludeHiddenElements: true })

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `icon-${String(props.name)}`, ...props }),
    MaterialCommunityIcons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `m-icon-${String(props.name)}`, ...props }),
  }
})

const mockIsLiquidGlassAvailable = jest.fn(() => true)
const mockIsGlassEffectAPIAvailable = jest.fn(() => true)
const MockGlassView = (props: Record<string, unknown>) =>
  React.createElement(View, { testID: 'mock-native-glass-view', ...props })

jest.mock('expo-glass-effect', () => ({
  GlassView: (props: Record<string, unknown>) => MockGlassView(props),
  GlassContainer: (props: Record<string, unknown>) => MockGlassView(props),
  isLiquidGlassAvailable: () => mockIsLiquidGlassAvailable(),
  isGlassEffectAPIAvailable: () => mockIsGlassEffectAPIAvailable(),
}))

jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    BlurView: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: 'mock-blur-view', ...props }),
  }
})

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  router: { push: jest.fn() },
}))

jest.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'viewer-1' } }),
}))

jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({
    isFavorite: false,
    toggle: jest.fn(),
  }),
}))

describe('D-205 — Card Glass Native View Reduction (0 GlassSurface per Card)', () => {
  const originalOS = Platform.OS

  const samplePills: ListingCardPill[] = [
    { key: 'model', label: 'لاندكروزر' },
    { key: 'year', label: '2024' },
    { key: 'trans', label: 'أوتوماتيك' },
    { key: 'mileage', label: '12 ألف كم' },
    // The fifth spec pill ('fuel') is cut by maxChips={4} with no "+N" pill. ("مع سائق" is a photo
    // pill since Dec 11, not a spec pill.)
    { key: 'fuel', label: 'بنزين' },
  ]

  const sampleItem = {
    id: 'car-d205',
    images: [] as string[],
    title: 'تويوتا لاندكروزر 2024',
    price: 28500,
    currency: 'OMR',
    status: 'ACTIVE',
    seller: { id: 'seller-99', isVerified: true },
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockIsLiquidGlassAvailable.mockReturnValue(true)
    mockIsGlassEffectAPIAvailable.mockReturnValue(true)
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'ios' })
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false)
  })

  afterEach(async () => {
    await cleanup()
    jest.restoreAllMocks()
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOS })
  })

  it('(a) the card contains ZERO GlassSurface / GlassView / BlurView, a solid opaque background, and plain mint spec pills', async () => {
    const rendered = await render(
      <ListingCardBase
        item={{ ...sampleItem, id: 'car-d205-a' }}
        title="تويوتا لاندكروزر 2024"
        priceLabel="28,500 ر.ع"
        isPriceNegotiable={true}
        location="مسقط"
        onPress={jest.fn()}
        pills={samplePills}
        maxChips={4}
      />
    )
    await act(async () => {})

    // 1. ZERO native GlassView / BlurView in the entire card (no card-level GlassSurface)
    expect(rendered.queryAllByTestId('mock-native-glass-view')).toHaveLength(0)
    expect(rendered.queryAllByTestId('mock-blur-view')).toHaveLength(0)
    expect(rendered.queryByTestId('listing-card-surface-glass-liquid')).toBeNull()
    expect(rendered.queryByTestId('listing-card-surface-glass-blur')).toBeNull()

    // 1b. The card root paints a solid opaque background instead of the glass surface
    const rootStyle = StyleSheet.flatten(rendered.getByTestId('listing-card-root').props.style)
    expect(rootStyle.backgroundColor).toBe(CardSystem.glass.cardSolidBg)
    expect(CardSystem.glass.cardSolidBg).toMatch(/^#[0-9A-Fa-f]{6}$/)
    expect(rootStyle.borderColor).toBe(CardSystem.glass.cardBorderColor)

    // 2. The spec pills are plain mint views (prototype, Dec 14): one Text inside, no glass and no wash
    for (const key of ['model', 'year', 'trans', 'mileage']) {
      expect(rendered.queryByTestId(`listing-card-pill-${key}-glass-liquid`)).toBeNull()
      const wrap = rendered.getByTestId(`listing-card-pill-wrap-${key}`)
      const wrapStyle = StyleSheet.flatten(wrap.props.style)
      expect(wrapStyle.backgroundColor).toBe(Colors.paleMint)
      expect(wrapStyle.borderColor).toBe(Colors.primarySoft32)
      expect(wrapStyle.borderRadius).toBe(CardSystem.radius.inner)
      expect(wrap.children.length).toBe(1)
    }

    // 3. No "+N" pill, and the pill past maxChips is not drawn
    expect(rendered.queryByTestId('listing-card-pill-wrap-remaining')).toBeNull()
    expect(rendered.queryByTestId('listing-card-pill-wrap-fuel')).toBeNull()

    // 4. Stage 3 look: price and "negotiable" sit on the photo as plain text, so they mount no glass and no wash
    expect(rendered.queryByTestId('listing-card-negotiable-pill-glass-liquid')).toBeNull()
    expect(rendered.queryByTestId('listing-card-price-pill-glass-liquid')).toBeNull()
    expect(rendered.getByTestId('listing-card-price').props.children).toBe('28,500 ر.ع')
    expect(rendered.getByTestId('listing-card-negotiable')).toBeTruthy()
  })

  it('(b) the React.memo comparator still tells real prop changes apart', () => {
    const baseProps = {
      item: { ...sampleItem, id: 'car-d205-b' },
      title: 'تويوتا لاندكروزر 2024',
      priceLabel: '28,500 ر.ع',
      isPriceNegotiable: true,
      location: 'مسقط',
      onPress: jest.fn(),
      pills: [...samplePills],
      maxChips: 4,
    }
    expect(areListingCardBasePropsEqual(baseProps, { ...baseProps })).toBe(true)
    expect(areListingCardBasePropsEqual(baseProps, { ...baseProps, maxChips: 3 })).toBe(false)
  })
})
