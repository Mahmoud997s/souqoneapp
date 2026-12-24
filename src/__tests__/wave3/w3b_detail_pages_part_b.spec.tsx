import { mapBusDetail } from '../../features/listing-detail/data/mappers/mapBusDetail'
import { stripMarkdown } from '../../features/listing-detail/data/mappers/stripMarkdown'
import type { BusDetailApi } from '../../types/busDetailApi.types'

describe('D-332 (PR-W3b): Detail Pages Part B Bug Batch', () => {
  it('1. keeps the location out of the bus specs and in vm.location', () => {
    const rawBus: BusDetailApi = {
      id: 'bus-1',
      title: 'حافلة تويوتا كوستر',
      slug: 'toyota-coaster',
      dealType: 'SALE',
      hasContract: false,
      busType: 'COASTER',
      make: 'Toyota',
      model: 'Coaster',
      year: 2022,
      capacity: 30,
      price: '18500',
      currency: 'OMR',
      isPriceNegotiable: false,
      withDriver: false,
      whatsappEnabled: false,
      hiddenByOwnerStatus: false,
      isPremium: false,
      viewCount: 0,
      governorateRef: { id: 1, nameAr: 'مسقط' },
      wilayaRef: { id: 10, nameAr: 'السيب' },
      features: [],
      status: 'ACTIVE',
      userId: 'u-1',
      user: {
        id: 'u-1',
        username: 'seller',
        createdAt: '2026-11-15T00:00:00Z',
      },
      version: 1,
      createdAt: '2026-11-15T00:00:00Z',
      updatedAt: '2026-11-15T00:00:00Z',
      images: [],
    }

    const vm = mapBusDetail(rawBus, { isAuthenticated: false, now: new Date('2026-11-15T12:00:00Z') })
    expect(vm.location.fullLocationText).toContain('مسقط')
    expect(vm.specItems.map((item) => item.key)).not.toEqual(expect.arrayContaining(['governorate']))
    expect(vm.specItems.map((item) => item.key)).not.toEqual(expect.arrayContaining(['wilaya']))
  })

  it('2. converts unordered list bullets (- item / * item / + item) to clean bullet "• item" in stripMarkdown', () => {
    const input = '- فحص المحرك\n  * تغيير الفلاتر\n+ وزن الأذرعة'
    expect(stripMarkdown(input)).toBe('• فحص المحرك\n• تغيير الفلاتر\n• وزن الأذرعة')
  })
})
