import * as fs from 'fs'
import * as path from 'path'
import { mapDetailLocation } from '../../utils/listing-detail/mapDetailLocation'
import { mapCarDetail } from '../../utils/listing-detail/mapCarDetail'
import { mapBusDetail } from '../../utils/listing-detail/mapBusDetail'
import { mapEquipmentDetail } from '../../utils/listing-detail/mapEquipmentDetail'
import { mapOperatorDetail } from '../../utils/listing-detail/mapOperatorDetail'
import { mapPartDetailViewModel } from '../../screens/parts/mappers/partDetailViewModel'
import { mapServiceDetailViewModel } from '../../screens/services/mappers/serviceDetailViewModel'

const NOW = new Date('2026-12-11T00:00:00Z')

const base = {
  id: 'x-1',
  title: 'إعلان',
  price: '100',
  currency: 'OMR',
  images: [],
  user: { id: 'u-1', displayName: 'بائع' },
  seller: { id: 'u-1', displayName: 'بائع' },
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
}

type Loc = Record<string, unknown>

const detailMappers: Array<[string, (loc: Loc) => { location: unknown }]> = [
  ['car', (loc) => mapCarDetail({ ...base, ...loc } as never)],
  ['bus', (loc) => mapBusDetail({ ...base, ...loc } as never, { isAuthenticated: false, now: NOW })],
  ['equipment', (loc) => mapEquipmentDetail({ ...base, ...loc } as never, { now: NOW })],
  ['operator', (loc) => mapOperatorDetail({ ...base, ...loc } as never)],
  ['part', (loc) => mapPartDetailViewModel({ ...base, ...loc } as never, { now: NOW })],
  ['service', (loc) => mapServiceDetailViewModel({ ...base, serviceType: 'MAINTENANCE', description: '', ...loc } as never)],
]

describe('mapDetailLocation: one location function for detail pages', () => {
  it('joins governorate and wilaya with an Arabic comma', () => {
    const loc = mapDetailLocation({
      governorateRef: { nameAr: 'مسقط' },
      wilayaRef: { nameAr: 'السيب' },
      latitude: 23.61,
      longitude: 58.54,
    })
    expect(loc).toEqual({
      governorateName: 'مسقط',
      wilayaName: 'السيب',
      fullLocationText: 'مسقط، السيب',
      hasCoordinates: true,
      latitude: 23.61,
      longitude: 58.54,
    })
  })

  it('shows the name once when governorate and wilaya are the same', () => {
    expect(
      mapDetailLocation({ governorateRef: { nameAr: 'مسقط' }, wilayaRef: { nameAr: 'مسقط' } }).fullLocationText,
    ).toBe('مسقط')
  })

  it('uses the governorate alone or the wilaya alone', () => {
    expect(mapDetailLocation({ governorateRef: { nameAr: 'ظفار' } }).fullLocationText).toBe('ظفار')
    expect(mapDetailLocation({ wilayaRef: { nameAr: 'صلالة' } }).fullLocationText).toBe('صلالة')
  })

  it('falls back to the plain governorate and city strings when there are no refs', () => {
    const loc = mapDetailLocation({ governorate: 'مسقط', city: 'بوشر' })
    expect(loc.fullLocationText).toBe('مسقط، بوشر')
  })

  it('ignores non-string governorate and city values', () => {
    expect(mapDetailLocation({ governorate: 5, city: {} }).fullLocationText).toBe('سلطنة عُمان')
  })

  it('shows "سلطنة عُمان" when nothing is known', () => {
    expect(mapDetailLocation({})).toEqual({
      governorateName: undefined,
      wilayaName: undefined,
      fullLocationText: 'سلطنة عُمان',
      hasCoordinates: false,
      latitude: undefined,
      longitude: undefined,
    })
  })

  it('treats missing, NaN or 0,0 coordinates as no map', () => {
    expect(mapDetailLocation({ latitude: 23.6 }).hasCoordinates).toBe(false)
    expect(mapDetailLocation({ latitude: NaN, longitude: 58.5 }).hasCoordinates).toBe(false)
    const zero = mapDetailLocation({ latitude: 0, longitude: 0 })
    expect(zero.hasCoordinates).toBe(false)
  })

  describe.each(detailMappers)('%s detail page', (_name, map) => {
    it('gives the same location as mapDetailLocation', () => {
      const input = {
        governorateRef: { nameAr: 'مسقط' },
        wilayaRef: { nameAr: 'السيب' },
        latitude: 23.61,
        longitude: 58.54,
      }
      expect(map(input).location).toEqual(mapDetailLocation(input))
    })

    it('shows no map for a listing stored at 0,0', () => {
      const vm = map({ governorateRef: { nameAr: 'مسقط' }, latitude: 0, longitude: 0 })
      expect(vm.location).toEqual(
        expect.objectContaining({ hasCoordinates: false, fullLocationText: 'مسقط' }),
      )
    })
  })

  describe('service detail page', () => {
    const service = (loc: Loc) =>
      mapServiceDetailViewModel({ ...base, serviceType: 'MAINTENANCE', description: '', ...loc } as never)

    it('shows "سلطنة عُمان" when the service has no location', () => {
      expect(service({ governorateRef: null, wilayaRef: null }).location.fullLocationText).toBe('سلطنة عُمان')
    })

    it('shows the name once when governorate and wilaya are the same', () => {
      expect(
        service({ governorateRef: { nameAr: 'مسقط' }, wilayaRef: { nameAr: 'مسقط' } }).location.fullLocationText,
      ).toBe('مسقط')
    })

    it('shows no map when a coordinate is NaN', () => {
      const vm = service({ latitude: NaN, longitude: 58.5 })
      expect(vm.location.hasCoordinates).toBe(false)
      expect(vm.location.latitude).toBeUndefined()
    })

    it('keeps the trimmed street address next to the shared location', () => {
      const input = { governorateRef: { nameAr: 'مسقط' }, wilayaRef: { nameAr: 'السيب' }, address: '  شارع 12  ' }
      expect(service(input).location).toEqual({ ...mapDetailLocation(input), address: 'شارع 12' })
    })
  })

  it('no detail mapper keeps its own copy of the location code', () => {
    const root = path.resolve(__dirname, '../..')
    const files = [
      'utils/listing-detail/mapCarDetail.ts',
      'utils/listing-detail/mapBusDetail.ts',
      'utils/listing-detail/mapEquipmentDetail.ts',
      'utils/listing-detail/mapOperatorDetail.ts',
      'screens/parts/mappers/partDetailViewModel.ts',
      'screens/services/mappers/serviceDetailViewModel.ts',
    ]
    for (const rel of files) {
      const src = fs.readFileSync(path.join(root, rel), 'utf8')
      expect({ rel, ownCopy: /function map(Part)?Location\b|عُمان|locationParts/.test(src) }).toEqual({ rel, ownCopy: false })
      expect({ rel, usesShared: /mapDetailLocation\(/.test(src) }).toEqual({ rel, usesShared: true })
    }
  })
})
