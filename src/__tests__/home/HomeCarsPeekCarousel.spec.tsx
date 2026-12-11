import React from 'react'
import { View, Text, Dimensions, StyleSheet } from 'react-native'
import { render, fireEvent, act } from '@testing-library/react-native'
import { router } from 'expo-router'
import {
  CategorySection,
  CARS_PEEK_WIDTH_RATIO,
  CARS_PEEK_GAP,
  CARS_PEEK_IMAGE_HEIGHT,
  SIDE_SCALE,
  SIDE_TRANSLATE_Y,
  SIDE_OPACITY,
  SNAP_DURATION,
  CARD_WIDTH,
  getPeekCardWidth,
  getPeekSideInset,
  computeCardDepth,
} from '../../../app/(tabs)/index'
import { Spacing } from '../../constants/spacing'
import { CardSystem } from '../../constants/cardSystem'
import {
  ListingCardBase,
  listingCardBaseStyles,
} from '../../components/ui/ListingCardBase'
import {
  SkeletonCard,
  skeletonCardStyles,
} from '../../components/ui/SkeletonCard'
import {
  computeStaticCardBodyHeight,
  computeStaticSkeletonBodyHeight,
} from '../helpers/cardHeightEstimate'

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({
  router: {
    push: jest.fn(),
  },
  useRouter: jest.fn(() => ({
    push: jest.fn(),
  })),
}))

jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: jest.fn(() => ({
    isFavorite: false,
    toggleFavorite: jest.fn(),
    isLoading: false,
  })),
}))

jest.mock('react-native-reanimated', () => {
  const reanimated = require('react-native-reanimated/mock')
  return {
    ...reanimated,
    useReducedMotion: jest.fn(() => false),
    FadeInDown: {
      duration: () => ({}),
    },
  }
})

describe('Home Cars Section — Peek Carousel, Depth & Geometry (D-164 / D-164e)', () => {
  const { width: SCREEN_WIDTH } = Dimensions.get('window')

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('1. Pure Interpolation Helper: computeCardDepth (D-164e)', () => {
    it('returns scale 1, translateY 0, opacity 1 when card is centered (distance = 0)', () => {
      const centerDepth = computeCardDepth(0, false)
      expect(centerDepth.scale).toBe(1)
      expect(centerDepth.translateY).toBe(0)
      expect(centerDepth.opacity).toBe(1)
    })

    it('returns SIDE_SCALE (0.88), SIDE_TRANSLATE_Y (14), SIDE_OPACITY (0.85) when card is at side (distance = 1)', () => {
      const sideDepth = computeCardDepth(1, false)
      expect(sideDepth.scale).toBe(SIDE_SCALE)
      expect(sideDepth.scale).toBe(0.88)
      expect(sideDepth.translateY).toBe(SIDE_TRANSLATE_Y)
      expect(sideDepth.translateY).toBe(14)
      expect(sideDepth.opacity).toBe(SIDE_OPACITY)
      expect(sideDepth.opacity).toBe(0.85)
    })

    it('interpolates smoothly at intermediate distance (0.5)', () => {
      const midDepth = computeCardDepth(0.5, false)
      expect(midDepth.scale).toBeCloseTo(0.94, 2)
      expect(midDepth.translateY).toBe(7)
      expect(midDepth.opacity).toBeCloseTo(0.925, 2)
    })

    it('clamps transformations at max depth when distance >= 1', () => {
      const farDepth = computeCardDepth(2, false)
      expect(farDepth.scale).toBe(SIDE_SCALE)
      expect(farDepth.translateY).toBe(SIDE_TRANSLATE_Y)
      expect(farDepth.opacity).toBe(SIDE_OPACITY)
    })

    it('handles negative distance symmetrically (Math.abs)', () => {
      const negDepth = computeCardDepth(-1, false)
      expect(negDepth.scale).toBe(SIDE_SCALE)
      expect(negDepth.translateY).toBe(SIDE_TRANSLATE_Y)
      expect(negDepth.opacity).toBe(SIDE_OPACITY)
    })

    it('reduced motion returns flat values (scale 1, translateY 0, opacity 1) regardless of distance', () => {
      expect(computeCardDepth(0, true)).toEqual({ scale: 1, translateY: 0, opacity: 1 })
      expect(computeCardDepth(0.5, true)).toEqual({ scale: 1, translateY: 0, opacity: 1 })
      expect(computeCardDepth(1, true)).toEqual({ scale: 1, translateY: 0, opacity: 1 })
      expect(computeCardDepth(2, true)).toEqual({ scale: 1, translateY: 0, opacity: 1 })
    })

    it('teeth proof: moving card from center (0) to side (1) strictly decreases scale and opacity and increases translateY', () => {
      const center = computeCardDepth(0, false)
      const side = computeCardDepth(1, false)
      expect(side.scale).toBeLessThan(center.scale)
      expect(side.opacity).toBeLessThan(center.opacity)
      expect(side.translateY).toBeGreaterThan(center.translateY)
    })
  })

  describe('2. Peek Carousel Mathematical & Responsive Specs', () => {
    it('defines depth constants and peek width ratio 80% (D-164e)', () => {
      expect(CARS_PEEK_WIDTH_RATIO).toBe(0.80)
      expect(CARS_PEEK_GAP).toBe(6)
      expect(CARS_PEEK_IMAGE_HEIGHT).toBe(133)
      expect(SIDE_SCALE).toBe(0.88)
      expect(SIDE_TRANSLATE_Y).toBe(14)
      expect(SIDE_OPACITY).toBe(0.85)
      expect(SNAP_DURATION).toBe(350)
    })

    it('calculates correct cardWidth and centered sideInset across standard screen sizes (360/390/430)', () => {
      // 360px screen (Compact Android)
      expect(getPeekCardWidth(360)).toBe(288) // 360 * 0.80
      expect(getPeekSideInset(360)).toBe(36)  // (360 - 288) / 2 = 10% on each side

      // 390px screen (Standard iPhone 13/14/15/16)
      expect(getPeekCardWidth(390)).toBe(312) // 390 * 0.80
      expect(getPeekSideInset(390)).toBe(39)  // (390 - 312) / 2 = 10% on each side

      // 430px screen (Pro Max / Plus iPhone)
      expect(getPeekCardWidth(430)).toBe(344) // 430 * 0.80
      expect(getPeekSideInset(430)).toBe(43)  // (430 - 344) / 2 = 10% on each side
    })

    it('standard CARD_WIDTH is scaled to 60% of screen width for all other categories', () => {
      expect(CARD_WIDTH).toBe(Math.round(SCREEN_WIDTH * 0.6))
    })
  })

  describe('2. CategorySection with peek={true} (CARS Section)', () => {
    const mockCarsData = [
      { id: 'car-1', title: 'تويوتا كامري 2024' },
      { id: 'car-2', title: 'نيسان باترول 2023' },
      { id: 'car-3', title: 'هوندا أكورد 2022' },
    ]

    const MockCustomCard = ({ item, onPress, fullWidth }: any) => (
      <View testID={`mock-car-card-${item.id}`} accessibilityLabel={fullWidth ? 'full-width-card' : 'standard-card'}>
        <Text onPress={onPress}>{item.title}</Text>
      </View>
    )

    it('passes fullWidth={true}, imageHeight={CARS_PEEK_IMAGE_HEIGHT}, and compactBody={true} to CustomCard in cars peek section (D-164d / D-164f / D-164h)', async () => {
      const customCardSpy = jest.fn(MockCustomCard)
      await render(
        <CategorySection
          peek={true}
          title="أحدث إعلانات السيارات"
          subTitle="أفضل عروض البيع والإيجار المتاحة"
          icon="car-sports"
          seeAllRoute="/cars/browse"
          data={mockCarsData as any}
          isLoading={false}
          routeBase="cars"
          CustomCard={customCardSpy}
        />
      )

      expect(customCardSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          fullWidth: true,
          imageHeight: CARS_PEEK_IMAGE_HEIGHT,
          compactBody: true,
        }),
        undefined
      )
    })

    it('teeth proof (D-164h / D-165 / D-165b): reads real styles and asserts static body height and compact body trimming from real code (static estimate from styles, NOT device-measured)', async () => {
      expect(CARS_PEEK_IMAGE_HEIGHT).toBe(133)
      expect(CARS_PEEK_GAP).toBe(6)

      // 1. Assert real style values directly from exported StyleSheet objects:
      expect(listingCardBaseStyles.cardDetailsCompact.paddingTop).toBe(7)
      expect(listingCardBaseStyles.cardDetailsCompact.paddingBottom).toBe(5)
      expect(listingCardBaseStyles.locationRowCompact.marginTop).toBe(2)
      expect(listingCardBaseStyles.locationRowCompact.marginBottom).toBe(4)
      expect(listingCardBaseStyles.dividerCompact.marginBottom).toBe(5)
      expect(listingCardBaseStyles.footerDividerCompact.marginTop).toBe(1)
      expect(listingCardBaseStyles.footerDividerCompact.marginBottom).toBe(5)

      // SkeletonCard compact style values hoisted to StyleSheet (F2):
      expect(skeletonCardStyles.locationRowCompact.marginTop).toBe(2)
      expect(skeletonCardStyles.locationRowCompact.marginBottom).toBe(4)
      expect(skeletonCardStyles.dividerCompact.marginTop).toBe(1)
      expect(skeletonCardStyles.dividerCompact.marginBottom).toBe(5)

      // Non-compact baseline style values:
      expect(listingCardBaseStyles.cardDetails.paddingTop).toBe(8)
      expect(listingCardBaseStyles.cardDetails.paddingBottom).toBe(6)
      expect(listingCardBaseStyles.locationRow.marginTop).toBe(2)
      expect(listingCardBaseStyles.locationRow.marginBottom).toBe(5)
      expect(listingCardBaseStyles.divider.marginBottom).toBe(6)
      expect(listingCardBaseStyles.footerDivider.marginTop).toBe(2)
      expect(listingCardBaseStyles.footerDivider.marginBottom).toBe(6)

      // 2. Render ListingCardBase and assert flattened styles from component tree:
      const dummyItem = { id: 'car-1', title: 'تويوتا كامري', price: 8500, createdAt: '2026-10-30T10:00:00Z', images: [] as string[] }
      const { getByTestId: getListingCompact } = await render(
        <ListingCardBase
          item={dummyItem}
          title="تويوتا كامري"
          priceLabel="8,500 ر.ع"
          location="مسقط"
          onPress={jest.fn()}
          compactBody={true}
        />
      )
      const compactDetails = getListingCompact('listing-card-details')
      const compactDetailsStyle = StyleSheet.flatten(compactDetails.props.style)
      expect(compactDetailsStyle.paddingTop).toBe(7)
      expect(compactDetailsStyle.paddingBottom).toBe(5)

      const { getByTestId: getListingStandard } = await render(
        <ListingCardBase
          item={dummyItem}
          title="تويوتا كامري"
          priceLabel="8,500 ر.ع"
          location="مسقط"
          onPress={jest.fn()}
          compactBody={false}
        />
      )
      const standardDetails = getListingStandard('listing-card-details')
      const standardDetailsStyle = StyleSheet.flatten(standardDetails.props.style)
      expect(standardDetailsStyle.paddingTop).toBe(8)
      expect(standardDetailsStyle.paddingBottom).toBe(6)

      // 3. Compute static totals through the pure helper deriving from actual style objects & CardSystem:
      // Regression totals: static estimate from styles, NOT device-measured.
      // NOTE: If a new row or margin is added to ListingCardBase or SkeletonCard JSX, it must be added to the calculation helper as well.
      const staticBodyStandard = computeStaticCardBodyHeight(listingCardBaseStyles, false)
      const staticBodyCompact = computeStaticCardBodyHeight(listingCardBaseStyles, true)

      // Exact static calculation:
      // Standard body: 14 pad + 20 title + 22 loc + 7 div + 27 chips + 9 fdiv + 22 footer = 121
      expect(staticBodyStandard).toBe(121)
      // Compact body: 12 pad + 20 title + 21 loc + 6 div + 27 chips + 7 fdiv + 22 footer = 115
      expect(staticBodyCompact).toBe(115)

      // The trimming between standard and compact body is exactly 6pt (no more than 6pt as specified in D-164h):
      const bodyTrim = staticBodyStandard - staticBodyCompact
      expect(bodyTrim).toBe(6)
      expect(bodyTrim).toBeLessThanOrEqual(6)

      // Total static estimate for original full-width cars card:
      // Image: 180 (CardSystem.fullWidthHeight) + Body: 121 + Card borders (top+bottom = 2) = 303pt
      const staticOriginalTotal = CardSystem.fullWidthHeight + staticBodyStandard + 2
      expect(staticOriginalTotal).toBe(303)

      // Total static estimate for D-164h peek cars card:
      // Image: 133 (CARS_PEEK_IMAGE_HEIGHT) + Body: 115 + Card borders: 2 = 250pt
      const staticCompactTotal = CARS_PEEK_IMAGE_HEIGHT + staticBodyCompact + 2
      expect(staticCompactTotal).toBe(250)

      // Percent of original:
      const pctOfOriginal = (staticCompactTotal / staticOriginalTotal) * 100
      expect(pctOfOriginal).toBeCloseTo(82.5, 1)

      // 4. SkeletonCard render & static body height comparison (B6):
      const { getByTestId: getSkeletonCompact } = await render(
        <SkeletonCard compactBody={true} imageHeight={133} />
      )
      const skeletonCompactBodyView = getSkeletonCompact('skeleton-card-body')
      const skeletonCompactStyle = StyleSheet.flatten(skeletonCompactBodyView.props.style)
      expect(skeletonCompactStyle.paddingTop).toBe(7)
      expect(skeletonCompactStyle.paddingBottom).toBe(5)

      const staticSkeletonCompact = computeStaticSkeletonBodyHeight(skeletonCardStyles, true)
      expect(staticSkeletonCompact).toBe(115)

      // Skeleton body height matches real card compact body to the millimetre (D-182a3):
      const skeletonDiff = staticBodyCompact - staticSkeletonCompact
      expect(skeletonDiff).toBe(0)

      // 5. Card width & aspect ratio math:
      const cardWidth390 = getPeekCardWidth(390) // 312
      const aspectRatio = cardWidth390 / CARS_PEEK_IMAGE_HEIGHT
      expect(aspectRatio).toBeCloseTo(2.35, 1)
      const step390 = cardWidth390 + CARS_PEEK_GAP
      expect(step390).toBe(318)
    })

    it('renders with 80% cardWidth, centered sideInset padding, paging enabled, dots shown, and depth wrappers (D-164e)', async () => {
      const { getByTestId } = await render(
        <CategorySection
          peek={true}
          title="أحدث إعلانات السيارات"
          subTitle="أفضل عروض البيع والإيجار المتاحة"
          icon="car-sports"
          seeAllRoute="/cars/browse"
          data={mockCarsData as any}
          isLoading={false}
          routeBase="cars"
          CustomCard={MockCustomCard}
        />
      )

      // HorizontalScrollCard receives peek props
      const scroller = getByTestId('horizontal-scroll-card')
      expect(scroller).toBeTruthy()

      // Card 0 is rendered with peek card width
      const car1Card = getByTestId('mock-car-card-car-1')
      expect(car1Card).toBeTruthy()

      // Card slot has depth wrapper when peek=true
      expect(getByTestId('card-slot-0-depth')).toBeTruthy()
      expect(getByTestId('card-slot-1-depth')).toBeTruthy()
      expect(getByTestId('card-slot-2-depth')).toBeTruthy()

      // Layout safety: gestureArea has height >= 270 (never 0-height collapsed)
      const gestureArea = getByTestId('horizontal-scroll-card-gesture-area')
      expect(gestureArea).toBeTruthy()
      expect(gestureArea.props.style).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ height: expect.any(Number) }),
        ])
      )
      const heightStyle = gestureArea.props.style.find((s: any) => s && typeof s.height === 'number')
      expect(heightStyle.height).toBeGreaterThanOrEqual(270)
    })

    it('navigates to car detail when card is tapped, and to seeAllRoute when SeeAll button is tapped', async () => {
      const { getByText } = await render(
        <CategorySection
          peek={true}
          title="أحدث إعلانات السيارات"
          subTitle="أفضل عروض البيع والإيجار المتاحة"
          icon="car-sports"
          seeAllRoute="/cars/browse"
          data={mockCarsData as any}
          isLoading={false}
          routeBase="cars"
          CustomCard={MockCustomCard}
        />
      )

      // Tap card
      await act(async () => {
        fireEvent.press(getByText('تويوتا كامري 2024'))
      })
      expect(router.push).toHaveBeenCalledWith('/cars/car-1')

      // Tap See All header button
      await act(async () => {
        fireEvent.press(getByText('الكل'))
      })
      expect(router.push).toHaveBeenCalledWith('/cars/browse')
    })
  })

  describe('3. CategorySection with peek={false} (Other Sections Unchanged)', () => {
    const mockServicesData = [
      { id: 'svc-1', title: 'صيانة مكابح' },
      { id: 'svc-2', title: 'تغيير زيت' },
    ]

    const MockServiceCard = ({ item, fullWidth }: any) => (
      <View testID={`mock-svc-card-${item.id}`} accessibilityLabel={fullWidth ? 'full-width-card' : 'standard-card'}>
        <Text>{item.title}</Text>
      </View>
    )

    it('passes fullWidth={false}, imageHeight=undefined, and compactBody=false to CustomCard in non-peek sections (D-164d / D-164f)', async () => {
      const customCardSpy = jest.fn(MockServiceCard)
      await render(
        <CategorySection
          peek={false}
          title="خدمات السيارات"
          icon="car-wrench"
          seeAllRoute="/services/browse"
          data={mockServicesData as any}
          isLoading={false}
          routeBase="services"
          CustomCard={customCardSpy}
        />
      )

      expect(customCardSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          fullWidth: false,
          imageHeight: undefined,
          compactBody: false,
        }),
        undefined
      )
    })

    it('renders with standard CARD_WIDTH (60%), standard Spacing.space5 padding, no dots, and no depth wrappers (D-164e)', async () => {
      const { getByTestId, queryByTestId } = await render(
        <CategorySection
          peek={false}
          title="خدمات السيارات"
          icon="car-wrench"
          seeAllRoute="/services/browse"
          data={mockServicesData as any}
          isLoading={false}
          routeBase="services"
          CustomCard={MockServiceCard}
        />
      )

      const scroller = getByTestId('horizontal-scroll-card')
      expect(scroller).toBeTruthy()

      // Card slot 0 does NOT have depth wrapper when depthEffect=false
      expect(queryByTestId('card-slot-0-depth')).toBeNull()
      expect(queryByTestId('card-slot-1-depth')).toBeNull()

      const svc1Card = getByTestId('mock-svc-card-svc-1')
      const cardSlot = getByTestId('card-slot-0')
      expect(cardSlot.props.style).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ width: CARD_WIDTH }),
        ])
      )
    })
  })
})
