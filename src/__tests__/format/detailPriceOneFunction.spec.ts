import fs from 'fs'
import path from 'path'
import * as detailFormatters from '../../utils/listing-detail/formatters'
import { mapPartDetailViewModel } from '../../features/listing-detail/data/mappers/mapPartDetail'
import { mapCarDetail } from '../../features/listing-detail/data/mappers/mapCarDetail'
import { mapBusDetail } from '../../features/listing-detail/data/mappers/mapBusDetail'
import { mapEquipmentDetail } from '../../features/listing-detail/data/mappers/mapEquipmentDetail'
import { makeCarDetail, makeBusDetail, makeEquipmentDetail } from '../helpers/typedFixtures'

/**
 * Cleanup plan F2b (detail pages): every detail page writes its price with the one card price
 * function (formatPriceAmount), and the part page shows the part's own currency instead of a
 * fixed "ر.ع". The old detail-only helper formatDetailPrice is gone.
 */
const ROOT = path.resolve(__dirname, '../../..')

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(full)
    return /\.(ts|tsx)$/.test(entry.name) && !/\.spec\.tsx?$/.test(entry.name) ? [full] : []
  })
}

const part = (extra: Record<string, unknown>) =>
  mapPartDetailViewModel({ id: 'p1', partName: 'فلتر', price: '1500', ...extra })

describe('detail pages use the one price function (F2b)', () => {
  it('formatDetailPrice is no longer exported', () => {
    expect((detailFormatters as Record<string, unknown>).formatDetailPrice).toBeUndefined()
  })

  it('no app source file mentions formatDetailPrice', () => {
    const hits = sourceFiles(path.join(ROOT, 'src'))
      .concat(sourceFiles(path.join(ROOT, 'app')))
      .filter((file) => fs.readFileSync(file, 'utf8').includes('formatDetailPrice'))
      .map((file) => path.relative(ROOT, file))
    expect(hits).toEqual([])
  })

  it('part page shows "$" for a USD part', () => {
    const vm = part({ currency: 'USD' })
    expect(vm.price.fullPriceLabel).toBe('1,500 $')
    expect(vm.price.currency).toBe('$')
  })

  it('part page shows "ر.ع" for an OMR part, never the code "OMR"', () => {
    const vm = part({ currency: 'OMR' })
    expect(vm.price.fullPriceLabel).toBe('1,500 ر.ع')
    expect(vm.price.currency).toBe('ر.ع')
  })

  it('part page keeps "ر.ع" when the part sends no currency', () => {
    const vm = part({})
    expect(vm.price.fullPriceLabel).toBe('1,500 ر.ع')
    expect(vm.price.currency).toBe('ر.ع')
  })

  it('part page with no price still shows the no-price text', () => {
    expect(part({ price: null }).price.fullPriceLabel).toBe('اسأل عن السعر')
  })

  it('car, bus and equipment pages keep their price text for a USD listing', () => {
    const car = mapCarDetail(makeCarDetail({ id: 'c1', title: 'x', price: 9000, currency: 'USD', dealType: 'SALE', seller: { id: 'u1', username: 's1', createdAt: '2026-01-01T00:00:00Z' } }))
    expect(car.price.fullPriceLabel).toBe('9,000 $')

    const bus = mapBusDetail(makeBusDetail({ id: 'b1', title: 'x', price: 12000.5, currency: 'USD', dealType: 'SALE' }), { isAuthenticated: false, now: new Date('2026-12-11T00:00:00Z') })
    expect(bus.price.fullPriceLabel).toBe('12,000.5 $')

    const equipment = mapEquipmentDetail(makeEquipmentDetail({ id: 'e1', title: 'x', price: 700, currency: 'OMR', dealType: 'SALE' }))
    expect(equipment.price.fullPriceLabel).toBe('700 ر.ع')
  })
})
