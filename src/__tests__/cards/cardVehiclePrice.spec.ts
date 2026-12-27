import { getVehiclePriceLabel } from '../../utils/cardItemHelpers'

interface Case {
  description: string
  input: Parameters<typeof getVehiclePriceLabel>[0]
  isRental: boolean
  expected: string
}

/** Prices as the mappers hand them over; vehiclePriceReadsMappedItem.spec.ts starts from the server rows. */
const cases: Case[] = [
  { description: 'priceText wins', input: { priceText: 'اسأل عن السعر', price: 50 }, isRental: false, expected: 'اسأل عن السعر' },
  { description: 'no price anywhere', input: {}, isRental: false, expected: 'اسأل عن السعر' },
  { description: 'sale price on item', input: { price: 4500 }, isRental: false, expected: '4,500 ر.ع' },
  { description: 'sale price in USD', input: { price: 12000, currency: 'USD' }, isRental: false, expected: '12,000 $' },
  { description: 'rental with priceLabel', input: { price: 25, priceLabel: 'يوم' }, isRental: true, expected: '25 ر.ع / يوم' },
  { description: 'rental with a daily price beats the item price', input: { price: 25, dailyPrice: 30 }, isRental: true, expected: '30 ر.ع / يوم' },
  { description: 'rental with a daily and a monthly price shows the daily one', input: { price: 25, dailyPrice: 30, monthlyPrice: 600 }, isRental: true, expected: '30 ر.ع / يوم' },
  { description: 'rental with a monthly price only', input: { monthlyPrice: 600 }, isRental: true, expected: '600 ر.ع / شهر' },
  { description: 'rental with no period', input: { price: 40 }, isRental: true, expected: '40 ر.ع' },
  { description: 'daily price on a sale listing has no suffix', input: { dailyPrice: 30 }, isRental: false, expected: '30 ر.ع' },
  { description: 'a decimal daily price gets separators', input: { dailyPrice: 1250.5 }, isRental: true, expected: '1,250.5 ر.ع / يوم' },
]

describe('getVehiclePriceLabel', () => {
  it.each(cases)('$description', ({ input, isRental, expected }) => {
    expect(getVehiclePriceLabel(input, { isRental })).toBe(expected)
  })
})
