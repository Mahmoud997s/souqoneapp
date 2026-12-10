/**
 * Characterization ("golden master") of the five card mappers: server list item → UnifiedCardItem.
 *
 * Inputs mirror what the list endpoints return (seller/user selects, image rows, location refs).
 * The mapped `raw` is checked by identity and replaced by a marker in the snapshot. Do NOT update
 * these snapshots with `-u` unless the change in output is intended and reviewed.
 */
import type { UnifiedCardItem } from '../types/unified-card.types'
import {
  mapListingToCard,
  mapBusToCard,
  mapEquipmentToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../utils/mappers'

const owner = (isVerified: boolean) => ({
  id: 'u-1',
  username: 'ahmed',
  displayName: 'أحمد البلوشي',
  avatarUrl: 'https://img.test/avatar.jpg',
  isVerified,
  governorate: 'MUSCAT',
  createdAt: '2025-01-01T00:00:00Z',
})

const images = [
  { id: 'i1', url: 'https://img.test/1.jpg', order: 0 },
  { id: 'i2', url: 'https://img.test/2.jpg', order: 1 },
]

function mapped(fn: (item: never) => UnifiedCardItem, input: Record<string, unknown>) {
  const out = fn(input as never)
  expect(out.raw).toBe(input)
  return { ...out, raw: '[raw]' }
}

describe('mapListingToCard (cars)', () => {
  const sale = {
    id: 'l1', title: 'كامري', price: '5200', currency: 'OMR', listingType: 'SALE', condition: 'used',
    make: 'Toyota', model: 'Camry', year: 2019, mileage: 85000, transmission: 'automatic',
    isPriceNegotiable: true, isPremium: false, whatsappEnabled: true, createdAt: '2026-12-01T10:00:00Z',
    images, _count: { images: 6 }, seller: owner(true),
    governorateRef: { id: 'g1', nameAr: 'مسقط' }, wilayaRef: { id: 'w1', nameAr: 'بوشر' },
  }
  const rental = {
    id: 'l2', title: 'إيجار', price: null, dailyPrice: '18', currency: 'OMR', listingType: 'RENTAL',
    make: 'Hyundai', model: 'Accent', year: 2022, images: [], seller: owner(false),
  }
  it.each([['sale', sale], ['rental', rental], ['noSeller', { id: 'l3', title: 'x', price: 1, images: [] }]])(
    '%s', (_n, input) => expect(mapped(mapListingToCard, input)).toMatchSnapshot(),
  )
})

describe('mapBusToCard', () => {
  const sale = {
    id: 'b1', title: 'كوستر', price: '21000', currency: 'OMR', busListingType: 'BUS_SALE', busType: 'MINIBUS',
    make: 'Toyota', model: 'Coaster', year: 2018, capacity: 30, mileage: 120000, isPriceNegotiable: false,
    createdAt: '2026-12-02T08:00:00Z', images, _count: { images: 3 }, user: owner(true),
    governorateRef: { id: 'g2', nameAr: 'صحار' },
  }
  const rental = {
    id: 'b2', title: 'إيجار', price: null, dailyPrice: '60', monthlyPrice: '1200', currency: 'OMR',
    busListingType: 'BUS_RENT', make: 'Isuzu', images: [], user: owner(false),
  }
  it.each([['sale', sale], ['rental', rental]])('%s', (_n, input) =>
    expect(mapped(mapBusToCard, input)).toMatchSnapshot(),
  )
})

describe('mapEquipmentToCard', () => {
  const sale = {
    id: 'e1', title: 'حفارة', price: '18000', currency: 'OMR', listingType: 'EQUIPMENT_SALE', equipmentType: 'EXCAVATOR',
    make: 'Caterpillar', model: '320D', year: 2016, condition: 'USED', hoursUsed: 8000, capacity: '20', weight: '21', power: '150',
    isPriceNegotiable: true, isPremium: false, createdAt: '2026-12-03T08:00:00Z', images, user: owner(true),
  }
  const rent = {
    id: 'e2', title: 'إيجار', price: null, dailyPrice: '120', currency: 'OMR', listingType: 'EQUIPMENT_RENT',
    make: 'Volvo', images: [], user: owner(false),
  }
  const wanted = {
    id: 'e3', title: 'مطلوب', price: null, budgetMin: '5000', budgetMax: '9000', currency: 'OMR',
    listingType: 'EQUIPMENT_WANTED', images: [],
  }
  it.each([['sale', sale], ['rent', rent], ['wanted', wanted]])('%s', (_n, input) =>
    expect(mapped(mapEquipmentToCard, input)).toMatchSnapshot(),
  )
})

describe('mapPartToCard', () => {
  const full = {
    id: 'p1', title: 'سفايف', price: '45', currency: 'OMR', partCategory: 'BRAKES', condition: 'NEW',
    partNumber: '04465-33470', compatibleMakes: ['Toyota', 'Nissan'], compatibleModels: ['Camry', 'Corolla'],
    yearFrom: 2015, yearTo: 2020, isPriceNegotiable: true, isPremium: false, createdAt: '2026-12-04T08:00:00Z',
    images, seller: owner(true), governorateRef: { id: 'g1', nameAr: 'مسقط' },
  }
  const brandOnly = { id: 'p2', price: 0, brand: 'Kia', images: [], seller: owner(false) }
  const userKey = { id: 'p3', title: 'قطعة', price: 3, images: [], user: owner(true) }
  it.each([['full', full], ['brandOnly', brandOnly], ['userKey', userKey]])('%s', (_n, input) =>
    expect(mapped(mapPartToCard, input)).toMatchSnapshot(),
  )
})

describe('mapServiceToCard', () => {
  const full = {
    id: 's1', title: 'صيانة', serviceName: 'صيانة سيارات', serviceType: 'MAINTENANCE', pricePerHour: '10', priceFrom: '5',
    whatsappEnabled: false, createdAt: '2026-12-05T08:00:00Z', images, user: owner(true),
    governorateRef: { id: 'g3', nameAr: 'نزوى' },
  }
  const minimal = { id: 's2', title: 'خدمة', images: [] }
  it.each([['full', full], ['minimal', minimal]])('%s', (_n, input) =>
    expect(mapped(mapServiceToCard, input)).toMatchSnapshot(),
  )
})
