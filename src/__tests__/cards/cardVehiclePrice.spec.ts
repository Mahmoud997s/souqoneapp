import { CardItemLike, getVehiclePriceLabel } from '../../utils/cardItemHelpers'

type Loose = Record<string, unknown>

interface Case {
  description: string
  input: Loose
  isRental: boolean
  expected: string
}

/**
 * The helper reads the flat card item only. Parity with the old card block over real server
 * rows, run through the mappers, is in vehiclePriceReadsMappedItem.spec.ts.
 */
const cases: Case[] = [
  { description: 'priceText wins', input: { priceText: 'تواصل للسعر', price: 50 }, isRental: false, expected: 'تواصل للسعر' },
  { description: 'no price anywhere', input: { title: 'x' }, isRental: false, expected: 'تواصل للسعر' },
  { description: 'sale price on item', input: { price: 4500 }, isRental: false, expected: '4,500 ر.ع' },
  { description: 'sale price in USD', input: { price: 12000, currency: 'USD' }, isRental: false, expected: '12,000 $' },
  { description: 'rental with priceLabel', input: { price: 25, priceLabel: 'يوم' }, isRental: true, expected: '25 ر.ع / يوم' },
  { description: 'rental with a daily price beats the item price', input: { price: 25, dailyPrice: 30 }, isRental: true, expected: '30 ر.ع / يوم' },
  { description: 'rental with a daily and a monthly price shows the daily one', input: { price: 25, dailyPrice: 30, monthlyPrice: 600 }, isRental: true, expected: '30 ر.ع / يوم' },
  { description: 'rental with a monthly price only', input: { monthlyPrice: 600 }, isRental: true, expected: '600 ر.ع / شهر' },
  { description: 'rental with no period', input: { price: 40 }, isRental: true, expected: '40 ر.ع' },
  { description: 'daily price on a sale listing has no suffix', input: { dailyPrice: 30 }, isRental: false, expected: '30 ر.ع' },
  { description: 'a decimal daily price gets separators', input: { dailyPrice: 1250.5 }, isRental: true, expected: '1,250.5 ر.ع / يوم' },
  { description: 'a price on the server row is not read', input: { price: 0, raw: { price: 300 } }, isRental: false, expected: 'تواصل للسعر' },
  { description: 'a daily price on the server row is not read', input: { price: 25, raw: { dailyPrice: '30' } }, isRental: true, expected: '25 ر.ع' },
  { description: 'a budget on the server row is not read', input: { price: 100, raw: { budgetMax: 900 } }, isRental: false, expected: '100 ر.ع' },
  { description: 'a currency on the server row is not read', input: { price: 70, raw: { currency: 'USD' } }, isRental: false, expected: '70 ر.ع' },
]

describe('getVehiclePriceLabel', () => {
  it.each(cases)('$description', ({ input, isRental, expected }) => {
    expect(getVehiclePriceLabel(input as CardItemLike, { isRental })).toBe(expected)
  })
})
