/**
 * Stage 4 of the card look: a frozen map of what each listing card really draws.
 *
 * The wrapper contract snapshots freeze the props each wrapper hands to ListingCardBase, so they
 * cannot see the look itself. This spec renders the real wrappers and ListingCardBase together,
 * for the five sections and the four places a card shows:
 *
 * - browse: a full card (browse lists, favourites);
 * - slider: the compact peek card (home and landing sliders), 170 photo;
 * - search: a full card with the seller hidden (search, and a seller's public profile);
 * - owner: the viewer owns the listing and the card carries the owner buttons (my listings);
 * - ownInBrowse: the viewer's own listing met on a browse or search list (no chat, no heart).
 *
 * Each map lists the card's parts in draw order with the words inside each part, so a change to
 * the shade, the price on the photo, the pills, the seller row or the quick chat button shows up
 * here as a readable line. Do NOT update these snapshots with `-u` unless the change is intended.
 */
import React from 'react'
import { AccessibilityInfo, Platform, View } from 'react-native'
import { render, act, cleanup } from '@testing-library/react-native'
import type { ReactTestRendererJSON } from 'react-test-renderer'
import { CarCard } from '../../components/cars/CarCard'
import { BusCard } from '../../components/buses/BusCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { PartCard } from '../../components/parts/PartCard'
import { ServiceCard } from '../../components/services/ServiceCard'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'
import { CARS_PEEK_IMAGE_HEIGHT } from '../../constants/peekCarousel'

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
  const Glass = (props: Record<string, unknown>) => ReactLib.createElement(RNView, props)
  return {
    GlassView: Glass,
    GlassContainer: Glass,
    isLiquidGlassAvailable: () => false,
    isGlassEffectAPIAvailable: () => false,
  }
})
jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return { BlurView: (props: Record<string, unknown>) => ReactLib.createElement(RNView, props) }
})
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))

const mockAuth: { user: { id: string } | null; isLoggedIn: boolean } = { user: { id: 'viewer-1' }, isLoggedIn: true }
jest.mock('../../store/authStore', () => ({
  useAuthStore: Object.assign(() => mockAuth, { getState: () => mockAuth }),
}))
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn() }),
}))
jest.mock('../../hooks/useStartChat', () => ({
  useStartChat: () => ({ startChat: jest.fn(() => Promise.resolve(null)) }),
}))
// PartCard reads the makes catalog through react-query; an empty catalog is the stable baseline.
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

type Row = Record<string, unknown>

// The card shows the time as "منذ ..." from now, so now is pinned.
const NOW = new Date('2026-12-08T10:00:00Z')
const originalOS = Platform.OS

const seller = {
  id: 'u1', username: 'seller_one', displayName: 'بائع تجريبي', avatarUrl: 'https://img.test/a.jpg',
  isVerified: true,
}
const sellerNoPhoto = { id: 'u1', username: 'seller_two', displayName: 'سالم', isVerified: false }
const muscat = { id: 1, nameAr: 'مسقط', nameEn: 'Muscat' }
const seeb = { id: 11, nameAr: 'السيب', nameEn: 'Seeb' }
const apiImages = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `i${i}`, url: `https://img.test/${i}.jpg`, order: i }))

const rows: Record<string, { card: 'car' | 'bus' | 'equipment' | 'part' | 'service'; row: Row }> = {
  carSaleNegotiable: {
    card: 'car',
    row: {
      id: 'c1', title: 'تويوتا لاندكروزر', description: '', price: 12500, currency: 'OMR',
      listingType: 'SALE', condition: 'USED', governorateRef: muscat, wilayaRef: seeb, isPremium: true,
      seller, images: apiImages(3), createdAt: '2026-12-01T10:00:00Z', make: 'Toyota',
      model: 'Land Cruiser', year: 2021, mileage: 64000, transmission: 'AUTOMATIC', isPriceNegotiable: true,
      status: 'ACTIVE',
    },
  },
  carRentalWithDriver: {
    card: 'car',
    row: {
      id: 'c2', title: 'هيونداي إلنترا', price: 0, dailyPrice: 12, currency: 'OMR', listingType: 'RENTAL',
      condition: 'used', governorate: 'OM_MUS', city: 'مطرح', isPremium: false, seller: sellerNoPhoto,
      images: apiImages(1), createdAt: '2026-12-07T10:00:00Z', make: 'Hyundai', model: 'Elantra',
      year: 2022, mileage: 30000, transmission: 'AUTOMATIC', withDriver: true,
    },
  },
  busSaleWithContractNoPhoto: {
    card: 'bus',
    row: {
      id: 'b2', title: 'باص مع عقد', busListingType: 'BUS_SALE_WITH_CONTRACT', busType: 'LARGE_BUS',
      price: 18000, currency: 'OMR', condition: 'USED', year: 2019, mileage: 210000, capacity: 50,
      model: 'Coaster', governorate: 'مسقط', user: seller, images: [], createdAt: '2026-12-05T10:00:00Z',
    },
  },
  equipRentWithOperator: {
    card: 'equipment',
    row: {
      id: 'e1', title: '', listingType: 'EQUIPMENT_RENT', equipmentType: 'EXCAVATOR', make: 'CAT',
      model: '320', year: 2018, hoursUsed: 5400, price: 0, dailyPrice: 95, currency: 'OMR',
      condition: 'USED', withOperator: true, isPremium: false, governorateRef: muscat, wilayaRef: seeb,
      user: seller, images: apiImages(2), createdAt: '2026-12-05T10:00:00Z',
    },
  },
  partNew: {
    card: 'part',
    row: {
      id: 'p1', title: 'عنوان الإعلان', partName: 'فلتر زيت', partCategory: 'ENGINE', condition: 'NEW',
      price: 8, currency: 'OMR', compatibleMakes: ['toyota'], yearFrom: 2015, yearTo: 2020,
      isPriceNegotiable: true, governorate: 'OM_MUS', seller, images: apiImages(2),
      createdAt: '2026-12-05T10:00:00Z', isOriginal: true, partNumber: '04152-YZZA1',
      compatibleVehicleTypes: ['CAR', 'BUS'],
    },
  },
  serviceHomeRange: {
    card: 'service',
    row: {
      id: 's1', serviceName: 'صيانة مكيفات', title: 'عنوان', serviceType: 'MAINTENANCE',
      providerType: 'WORKSHOP', providerName: 'ورشة', price: 10, priceTo: 25, currency: 'OMR',
      isHomeService: true, governorate: 'OM_MUS', user: seller, images: apiImages(1),
      createdAt: '2026-12-05T10:00:00Z',
      // NOW is Tuesday 14:00 in Oman, inside these hours, so the card says open now.
      workingDays: ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU'], workingHoursOpen: '08:00', workingHoursClose: '18:00',
    },
  },
}

type Mode = 'browse' | 'slider' | 'search' | 'owner' | 'ownInBrowse'
const MODES: Mode[] = ['browse', 'slider', 'search', 'owner', 'ownInBrowse']

function element(card: string, row: Row, mode: Mode): React.ReactElement {
  const props = {
    onPress: jest.fn(),
    fullWidth: true,
    ...(mode === 'slider' ? { compactBody: true, imageHeight: CARS_PEEK_IMAGE_HEIGHT } : {}),
    ...(mode === 'search' ? { hideSeller: true } : {}),
    ...(mode === 'owner'
      ? { ownerActions: <View testID="owner-actions-stub" />, disableImageSwipe: true }
      : {}),
  }
  switch (card) {
    case 'car':
      return <CarCard {...props} item={mapListingToCard(row as never)} />
    case 'bus':
      return <BusCard {...props} item={mapBusToCard(row as never)} />
    case 'equipment':
      return <EquipCard {...props} item={mapEquipmentToCard(row as never)} />
    case 'part':
      return <PartCard {...props} item={mapPartToCard(row as never)} />
    default:
      return <ServiceCard {...props} item={mapServiceToCard(row as never)} />
  }
}

// Inner decoration that says nothing about the layout.
const SKIP = /(-layered-wash|-top-highlight)$|^card-image-slide-/

/** The card's parts in draw order, each with the words drawn inside it (not inside a later part). */
function layoutMap(tree: ReactTestRendererJSON | ReactTestRendererJSON[] | null): string[] {
  const lines: { id: string; depth: number; text: string[] }[] = []
  const walk = (node: ReactTestRendererJSON | string, owner: number, depth: number) => {
    if (typeof node === 'string') {
      if (owner >= 0 && node.trim()) lines[owner].text.push(node.trim())
      return
    }
    const id = node.props?.testID as string | undefined
    let next = owner
    let nextDepth = depth
    if (id && !id.startsWith('icon-') && !id.startsWith('m-icon-') && !SKIP.test(id)) {
      lines.push({ id, depth, text: [] })
      next = lines.length - 1
      nextDepth = depth + 1
    } else if (id && (id.startsWith('icon-') || id.startsWith('m-icon-')) && owner >= 0) {
      lines[owner].text.push(`[${id.replace(/^m?-?icon-/, '')}]`)
    }
    for (const child of node.children ?? []) walk(child as ReactTestRendererJSON | string, next, nextDepth)
  }
  for (const root of Array.isArray(tree) ? tree : tree ? [tree] : []) walk(root, -1, 0)
  return lines.map((l) => `${'  '.repeat(l.depth)}${l.id}${l.text.length ? `: ${l.text.join(' | ')}` : ''}`)
}

describe('card layout map per section and place (frozen)', () => {
  beforeEach(() => {
    jest.useFakeTimers({
      now: NOW,
      doNotFake: [
        'nextTick', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout',
        'clearTimeout', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
        'requestIdleCallback', 'cancelIdleCallback', 'hrtime', 'performance',
      ],
    })
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'ios' })
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false)
  })

  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
    jest.useRealTimers()
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOS })
  })

  const cases = Object.keys(rows).flatMap((name) => MODES.map((mode) => [name, mode] as const))

  it.each(cases)('%s / %s', async (name, mode) => {
    mockAuth.user = { id: mode === 'owner' || mode === 'ownInBrowse' ? 'u1' : 'viewer-1' }
    const { card, row } = rows[name]
    const view = await render(element(card, row, mode))
    await act(async () => {})
    expect(layoutMap(view.toJSON())).toMatchSnapshot()
  })
})
