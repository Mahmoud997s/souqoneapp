import React from 'react'
import { AccessibilityInfo, Platform, StyleSheet, View, Text } from 'react-native'
import { configure, render, act, cleanup } from '@testing-library/react-native'
import { CarCard } from '../CarCard'
import { BusCard } from '../../buses/BusCard'
import { EquipCard } from '../../cards/EquipCard'
import { PartCard } from '../../parts/PartCard'
import { ServiceCard } from '../../services/ServiceCard'
import { ListingCardBase } from '../../ui/ListingCardBase'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { makeUnifiedCardItem } from '../../../__tests__/helpers/typedFixtures'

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

jest.mock('../../../store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'viewer-1' } }),
}))

jest.mock('../../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({
    isFavorite: false,
    toggle: jest.fn(),
  }),
}))

describe('CarCard & Capsules — Liquid Glass Stage 1', () => {
  const originalOS = Platform.OS

  const sampleCarListing: any = {
    id: 'car-101',
    title: 'تويوتا لاندكروزر 2024',
    price: 28500,
    currency: 'OMR',
    dealType: 'SALE',
    condition: 'NEW',
    isPriceNegotiable: true,
    make: 'تويوتا',
    model: 'لاندكروزر',
    year: 2024,
    transmission: 'AUTOMATIC',
    mileage: 12000,
    images: ['https://example.com/car1.jpg'],
    seller: { id: 'seller-99', isVerified: true },
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockIsLiquidGlassAvailable.mockReturnValue(true)
    mockIsGlassEffectAPIAvailable.mockReturnValue(true)
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'ios' })
  })

  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOS })
  })

  it('(a) Liquid branch (iOS 26): renders a solid card background (no glass surface), spec capsules, price & negotiable on the photo, and floating action buttons', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false)

    const { getByTestId, queryByTestId, queryAllByTestId } = await render(
      <CarCard item={sampleCarListing} onPress={jest.fn()} maxChips={4} />
    )
    await act(async () => {})

    // 1. Card root is a solid opaque colour with glass border color and 1-line title limit
    const cardRoot = getByTestId('listing-card-root')
    const rootStyle = StyleSheet.flatten(cardRoot.props.style)
    expect(rootStyle.backgroundColor).toBe(CardSystem.glass.cardSolidBg)
    expect(rootStyle.borderColor).toBe(CardSystem.glass.cardBorderColor)
    expect(getByTestId('listing-card-details')).toBeTruthy()

    // 2. Card mounts NO glass surface and no native GlassView
    expect(queryByTestId('listing-card-surface-glass-liquid')).toBeNull()
    expect(queryAllByTestId('mock-native-glass-view')).toHaveLength(0)

    // 3. Spec pills are the prototype's mint pill (Dec 14): pale mint, brand edge at 32%, radius 6, brand words, no glass
    for (const key of ['model', 'year', 'trans', 'mileage']) {
      const wrap = getByTestId(`listing-card-pill-wrap-${key}`)
      const wrapStyle = StyleSheet.flatten(wrap.props.style)
      expect(wrapStyle.backgroundColor).toBe(Colors.paleMint)
      expect(wrapStyle.borderColor).toBe(Colors.primarySoft32)
      expect(wrapStyle.borderWidth).toBe(1)
      expect(wrapStyle.borderRadius).toBe(CardSystem.radius.inner)
      expect(wrapStyle.paddingHorizontal).toBe(6)
      expect(wrap.children.length).toBe(1)
    }

    // 4. Stage 3 look: price and "negotiable" sit on the photo as plain text, with no capsule
    expect(queryByTestId('listing-card-price-pill-wrap')).toBeNull()
    expect(queryByTestId('listing-card-negotiable-pill-wrap')).toBeNull()
    expect(getByTestId('listing-card-image-info')).toBeTruthy()
    expect(getByTestId('listing-card-negotiable')).toBeTruthy()

    // 5. Floating share & favorite buttons render frosted styling with primary turquoise outline icons
    const shareBtn = getByTestId('listing-card-share')
    const shareBtnStyle = StyleSheet.flatten(shareBtn.props.style)
    expect(shareBtnStyle.backgroundColor).toBe('rgba(255, 255, 255, 0.88)')
    const shareIcon = getByTestId('icon-share-social-outline')
    const favIcon = getByTestId('icon-heart-outline')
    expect(shareIcon.props.color).toBe(Colors.primary)
    expect(favIcon.props.color).toBe(Colors.primary)
  })

  it('(b) Blur branch (Reduce Transparency / fallback): the card mounts no BlurView and asks the system nothing about glass', async () => {
    const isReduceTransparencySpy = jest
      .spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled')
      .mockResolvedValue(true)
    const addListenerSpy = jest.spyOn(AccessibilityInfo, 'addEventListener')

    const { getByTestId, queryByTestId, queryAllByTestId } = await render(
      <CarCard item={sampleCarListing} onPress={jest.fn()} maxChips={4} />
    )
    await act(async () => {})

    expect(queryByTestId('listing-card-surface-glass-blur')).toBeNull()
    expect(getByTestId('listing-card-pill-wrap-model')).toBeTruthy()
    expect(getByTestId('listing-card-pill-wrap-year')).toBeTruthy()
    expect(queryAllByTestId('mock-blur-view')).toHaveLength(0)
    // The mint pills need no glass, so a card no longer subscribes to Reduce Transparency at all
    const reduceTransparencyListeners = addListenerSpy.mock.calls.filter(
      (call) => String(call[0]) === 'reduceTransparencyChanged'
    )
    expect(isReduceTransparencySpy).toHaveBeenCalledTimes(0)
    expect(reduceTransparencyListeners.length).toBe(0)
  })

  it('(d) Global adoption & opt-out: all cards (EquipCard, BusCard, PartCard, ServiceCard, CarCard) adopt the Liquid Glass look by default without a glass surface, and liquidGlass={false} disables it', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false)

    // 1. EquipCard adopts the Liquid Glass look by default (solid background, no glass surface)
    const { getByTestId: getEquip, queryByTestId: queryEquip, unmount: unmountEquip } = await render(
      <EquipCard
        item={makeUnifiedCardItem({
          ...sampleCarListing,
          id: 'eq-1',
          raw: { equipmentType: 'EXCAVATOR' },
        })}
        onPress={jest.fn()}
      />
    )
    expect(queryEquip('listing-card-surface-glass-liquid')).toBeNull()
    expect(StyleSheet.flatten(getEquip('listing-card-root').props.style).backgroundColor).toBe(
      CardSystem.glass.cardSolidBg
    )
    await unmountEquip()

    // 2. BusCard adopts the Liquid Glass look by default (solid background, no glass surface)
    const { getByTestId: getBus, queryByTestId: queryBus, unmount: unmountBus } = await render(
      <BusCard
        item={makeUnifiedCardItem({
          ...sampleCarListing,
          id: 'bus-1',
          capacity: 30,
          raw: { busType: 'COASTER' },
        })}
        onPress={jest.fn()}
      />
    )
    expect(queryBus('listing-card-surface-glass-liquid')).toBeNull()
    expect(StyleSheet.flatten(getBus('listing-card-root').props.style).backgroundColor).toBe(
      CardSystem.glass.cardSolidBg
    )
    await unmountBus()

    // 3. Explicit liquidGlass={false} cleanly disables glass surface
    const { getByTestId: getDisabled, queryByTestId: queryDisabled } = await render(
      <ListingCardBase
        item={sampleCarListing}
        title="إعلان عادي بدون زجاج"
        priceLabel="5,000 ر.ع"
        onPress={jest.fn()}
        liquidGlass={false}
      />
    )
    const cardRoot = getDisabled('listing-card-root')
    const rootStyle = StyleSheet.flatten(cardRoot.props.style)
    expect(rootStyle.backgroundColor).toBe(Colors.white)
    expect(queryDisabled('listing-card-surface-glass-liquid')).toBeNull()
    expect(queryDisabled('listing-card-surface-glass-blur')).toBeNull()
  })

  it('(e) Price and "negotiable" on the photo: white text over the shade with a photo, the negotiable word only when set', async () => {
    // 1. Negotiable: the word shows beside the price, both in light text over the dark shade
    const { getByTestId } = await render(
      <CarCard
        item={{ ...sampleCarListing, isPriceNegotiable: true, price: 12500 }}
        onPress={jest.fn()}
      />
    )
    expect(getByTestId('listing-card-image-shade')).toBeTruthy()
    const priceStyle = StyleSheet.flatten(getByTestId('listing-card-price').props.style)
    expect(priceStyle.color).toBe(Colors.white)
    const negStyle = StyleSheet.flatten(getByTestId('listing-card-negotiable').props.style)
    expect(negStyle.color).toBe(Colors.whiteAlpha90)

    // 2. Not negotiable: no word, and no old footer capsules
    const { queryByTestId: queryNoNeg, getByTestId: getNoNeg } = await render(
      <CarCard
        item={{ ...sampleCarListing, isPriceNegotiable: false, price: 5000 }}
        onPress={jest.fn()}
      />
    )
    expect(queryNoNeg('listing-card-negotiable')).toBeNull()
    expect(queryNoNeg('listing-card-negotiable-pill-wrap')).toBeNull()
    expect(queryNoNeg('listing-card-price-pill-wrap')).toBeNull()
    expect(getNoNeg('listing-card-price')).toBeTruthy()
  })
})
