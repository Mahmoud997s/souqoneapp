import React from 'react'
import { StyleSheet } from 'react-native'
import { configure, render } from '@testing-library/react-native'
import { CardImageSwiper } from '../components/ui/CardImageSwiper'
import { CarCard } from '../components/cars/CarCard'
import { BusCard } from '../components/buses/BusCard'
import { EquipCard } from '../components/cards/EquipCard'
import { PartCard } from '../components/parts/PartCard'
import { ServiceCard } from '../components/services/ServiceCard'
import {
  mapListingToCard,
  mapBusToCard,
  mapEquipmentToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../utils/mappers'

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
  return {
    Image: (props: any) => ReactLib.createElement(View, { testID: 'mock-expo-image', ...props }),
  }
})

jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View } = require('react-native')
  return {
    BlurView: (props: any) => ReactLib.createElement(View, { testID: 'mock-blur-view', ...props }),
  }
})

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
    MaterialCommunityIcons: ({ name }: { name: string }) => ReactLib.createElement(Text, null, name),
  }
})

jest.mock('../hooks/useCars', () => ({
  useBrands: () => ({ data: [] }),
}))

jest.mock('../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn(), isBusy: false }),
}))

jest.mock('../store/authStore', () => ({
  useAuthStore: () => ({ user: null }),
}))

describe('D-386: Photo counter on 1+ images & card fixes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('1. Photo count badge (shows "1" for 1 image, hides when count unknown)', () => {
    it('shows Western "1" badge on CardImageSwiper when 1 image exists', async () => {
      const view = await render(
        <CardImageSwiper
          images={['https://example.com/1.jpg']}
          imageCount={1}
          cardWidth={240}
        />,
      )
      expect(view.getByTestId('card-image-count-badge')).toBeTruthy()
      expect(view.getByText('1')).toBeTruthy()
    })

    it('hides photo count badge when imageCount is null (unknown) or hideImageCountBadge is true', async () => {
      const r1 = await render(
        <CardImageSwiper
          images={['https://example.com/1.jpg']}
          imageCount={null}
          cardWidth={240}
        />,
      )
      expect(r1.queryByTestId('card-image-count-badge')).toBeNull()
    })

    it('hides photo count badge on CardImageSwiper when hideImageCountBadge is true', async () => {
      const r2 = await render(
        <CardImageSwiper
          images={['https://example.com/1.jpg']}
          imageCount={3}
          hideImageCountBadge
          cardWidth={240}
        />,
      )
      expect(r2.queryByTestId('card-image-count-badge')).toBeNull()
    })

    it('renders "1" badge on CarCard with 1 image', async () => {
      const item = mapListingToCard({
        id: 'car-1',
        title: 'تويوتا كامري',
        price: 4500,
        images: [{ url: 'https://example.com/car1.jpg' }],
        _count: { images: 1 },
        governorate: 'MUSCAT',
      })
      const view = await render(
        <CarCard item={item as any} onPress={jest.fn()} fullWidth disableImageSwipe />,
      )
      expect(view.getByTestId('card-image-count-badge')).toBeTruthy()
      expect(view.getByText('1')).toBeTruthy()
    })

    it('renders "1" badge on BusCard with 1 image', async () => {
      const item = mapBusToCard({
        id: 'bus-1',
        title: 'حافلة كوستر',
        price: 12000,
        images: [{ url: 'https://example.com/bus1.jpg' }],
        _count: { images: 1 },
        governorate: 'MUSCAT',
      })
      const view = await render(
        <BusCard item={item as any} onPress={jest.fn()} fullWidth disableImageSwipe />,
      )
      expect(view.getByTestId('card-image-count-badge')).toBeTruthy()
      expect(view.getByText('1')).toBeTruthy()
    })

    it('renders "1" badge on EquipCard with 1 image', async () => {
      const item = mapEquipmentToCard({
        id: 'eq-1',
        title: 'حفارة كاتربيلر',
        price: 25000,
        images: [{ url: 'https://example.com/eq1.jpg' }],
        _count: { images: 1 },
        governorate: 'MUSCAT',
      })
      const view = await render(
        <EquipCard item={item as any} onPress={jest.fn()} fullWidth disableImageSwipe />,
      )
      expect(view.getByTestId('card-image-count-badge')).toBeTruthy()
      expect(view.getByText('1')).toBeTruthy()
    })

    it('renders "1" badge on PartCard with 1 image', async () => {
      const item = mapPartToCard({
        id: 'part-1',
        partName: 'فلتر هواء أصلي',
        price: 25,
        condition: 'NEW',
        isOriginal: true,
        images: [{ url: 'https://example.com/part1.jpg' }],
        _count: { images: 1 },
        governorate: 'MUSCAT',
      })
      const view = await render(
        <PartCard item={item} onPress={jest.fn()} fullWidth disableImageSwipe />,
      )
      expect(view.getByTestId('card-image-count-badge')).toBeTruthy()
      expect(view.getByText('1')).toBeTruthy()
    })

    it('renders "1" badge on ServiceCard with 1 image', async () => {
      const item = mapServiceToCard({
        id: 'svc-1',
        serviceName: 'صيانة مكيفات',
        priceFrom: 15,
        images: [{ url: 'https://example.com/svc1.jpg' }],
        _count: { images: 1 },
        governorate: 'MUSCAT',
      })
      const view = await render(
        <ServiceCard item={item} onPress={jest.fn()} fullWidth disableImageSwipe />,
      )
      expect(view.getByTestId('card-image-count-badge')).toBeTruthy()
      expect(view.getByText('1')).toBeTruthy()
    })
  })

  describe('3. PartCard single overlay badge, EquipCard neutral placeholder & Favorites width/empty lines', () => {
    it('PartCard shows ONE primary condition badge on image and moves originality into pills without duplicating condition', async () => {
      const item = mapPartToCard({
        id: 'part-2',
        partName: 'رديتر كامري',
        price: 65,
        condition: 'NEW',
        isOriginal: true,
        images: [{ url: 'https://example.com/rad.jpg' }],
        _count: { images: 2 },
        governorate: 'MUSCAT',
      })
      const view = await render(
        <PartCard item={item} onPress={jest.fn()} fullWidth disableImageSwipe maxChips={6} />,
      )
      // Condition appears once (overlay badge), NOT duplicated as a pill
      expect(view.getAllByText('جديد')).toHaveLength(1)
      // Originality moved into pills (single overlay badge on image)
      expect(view.getByTestId('listing-card-pill-wrap-orig')).toBeTruthy()
      expect(view.queryByTestId('listing-card-pill-wrap-cond')).toBeNull()
    })

    it('EquipCard renders neutral token-based placeholder with icon and label when listing has no images', async () => {
      const item = mapEquipmentToCard({
        id: 'eq-no-img',
        title: 'رافعة شوكية',
        price: 8500,
        images: [],
        governorate: 'MUSCAT',
      })
      const view = await render(
        <EquipCard item={item as any} onPress={jest.fn()} fullWidth />,
      )
      expect(view.getByTestId('listing-card-image-placeholder')).toBeTruthy()
      expect(view.getByText('لا توجد صورة')).toBeTruthy()
      expect(view.queryByTestId('card-image-count-badge')).toBeNull()
    })

    it('Favorites fullWidth cards use uniform stretch width and hide empty location row when location & date are missing', async () => {
      const busNoLoc = mapBusToCard({
        id: 'bus-no-loc',
        title: 'حافلة بدون موقع',
        price: 9000,
        images: [{ url: 'https://example.com/b.jpg' }],
        _count: { images: 1 },
      })
      const view = await render(
        <BusCard item={busNoLoc as any} onPress={jest.fn()} fullWidth disableImageSwipe />,
      )
      const root = view.getByTestId('listing-card-root')
      const flat = StyleSheet.flatten(root.props.style)
      expect(flat.width).toBe('100%')
      expect(flat.alignSelf).toBe('stretch')
      expect(view.queryByTestId('listing-card-location-row')).toBeNull()
    })
  })
})
