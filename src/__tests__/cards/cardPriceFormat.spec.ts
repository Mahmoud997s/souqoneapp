import fs from 'fs'
import path from 'path'
import { PRICE_ON_REQUEST, formatPriceAmount, parsePriceAmount } from '../../utils/numberFormat'
import { CardItemLike, getPartPriceLabel, getServicePriceLabel } from '../../utils/cardItemHelpers'
import { mapEquipmentToCard, mapPartToCard } from '../../utils/mappers'

const ROOT = path.resolve(__dirname, '../../..')
const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/** Cleanup plan F2a: one card price format and one "no price" text. */
describe('one card price format (F2a)', () => {
  describe('parsePriceAmount', () => {
    it.each([
      [4500, 4500],
      ['4500.5', 4500.5],
      ['0', 0],
      [null, 0],
      [undefined, 0],
      ['abc', 0],
    ])('%p reads as %p', (input, expected) => {
      expect(parsePriceAmount(input)).toBe(expected)
    })
  })

  describe('formatPriceAmount', () => {
    it.each([
      [18000, undefined, '18,000 ر.ع'],
      ['4500.5', 'OMR', '4,500.5 ر.ع'],
      [999, 'ر.ع', '999 ر.ع'],
      [1250, 'USD', '1,250 $'],
      [1000000, undefined, '1,000,000 ر.ع'],
    ])('%p with %p shows %p', (amount, currency, expected) => {
      expect(formatPriceAmount(amount, currency)).toBe(expected)
    })
  })

  it('part card price gets separators and keeps USD from the server row', () => {
    expect(getPartPriceLabel({ id: 'p', title: 't', images: [], price: 12500 })).toBe('12,500 ر.ع')
    expect(getPartPriceLabel(mapPartToCard({ id: 'p', price: '3200', currency: 'USD' }))).toBe('3,200 $')
    expect(getPartPriceLabel({ id: 'p', title: 't', images: [] })).toBe(PRICE_ON_REQUEST)
  })

  it('service card price and range get separators', () => {
    const base = { id: 's', title: 't', images: [] }
    expect(getServicePriceLabel({ ...base, price: 1500 })).toBe('من 1,500 ر.ع')
    expect(getServicePriceLabel({ ...base, price: 1500, raw: { priceTo: 2500 } })).toBe('1,500 - 2,500 ر.ع')
    expect(getServicePriceLabel(base)).toBe(PRICE_ON_REQUEST)
  })

  it('wanted equipment budget text is unchanged and uses the shared format', () => {
    expect(mapEquipmentToCard({ id: 'e', listingType: 'EQUIPMENT_WANTED', budgetMin: '1000', budgetMax: '5000' }).priceText).toBe(
      '1,000 - 5,000 ر.ع',
    )
    expect(mapEquipmentToCard({ id: 'e', listingType: 'EQUIPMENT_WANTED' }).priceText).toBe(PRICE_ON_REQUEST)
  })

  it('the "no price" text is written once, in numberFormat.ts', () => {
    for (const rel of [
      'src/utils/mappers.ts',
      'src/utils/cardItemHelpers.ts',
      'src/components/cards/OperatorCard.tsx',
    ]) {
      expect(read(rel)).not.toMatch(/تواصل للسعر|السعر عند التواصل/)
    }
    expect(read('src/utils/numberFormat.ts')).toMatch(/export const PRICE_ON_REQUEST = 'تواصل للسعر'/)
  })

  it('the old card price helpers are gone', () => {
    expect(read('src/utils/format.ts')).not.toMatch(/formatPrice/)
    expect(read('src/utils/mappers.ts')).not.toMatch(/safePrice|toLocaleString\('en-US'\)\} ر\.ع/)
    expect(read('src/utils/cardItemHelpers.ts')).not.toMatch(/toLocaleString|withCurrency = \(amount: unknown\) => `/)
  })
})
