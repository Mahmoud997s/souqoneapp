import { getVehiclePriceLabel } from '../../utils/cardItemHelpers'
import { mapBusToCard, mapEquipmentToCard, mapListingToCard } from '../../utils/mappers'

const sections = [
  ['car', mapListingToCard],
  ['bus', mapBusToCard],
  ['equipment', mapEquipmentToCard],
] as const

/** The line a card shows for a server row. The server sends decimals as text. */
const lineOf = (toCard: (row: object) => ReturnType<typeof mapListingToCard>, row: object) => {
  const card = toCard({ id: 'x', title: 't', ...row })
  return getVehiclePriceLabel(card, { isRental: card.dealType === 'RENTAL' })
}

describe.each(sections)('the price line of a %s, from the server row', (_section, toCard) => {
  it.each([
    ['for sale', { dealType: 'SALE', price: '5000.00' }, '5,000 ر.ع'],
    ['for sale with a rental price left on it', { dealType: 'SALE', price: 5000, dailyPrice: '30.00' }, '5,000 ر.ع'],
    ['for rent by the day', { dealType: 'RENTAL', dailyPrice: '30.00' }, '30 ر.ع / يوم'],
    ['for rent by the month', { dealType: 'RENTAL', monthlyPrice: '600.00' }, '600 ر.ع / شهر'],
    ['for rent by both', { dealType: 'RENTAL', dailyPrice: 25, monthlyPrice: 600 }, '25 ر.ع / يوم'],
    ['for rent, with a sale price left on it', { dealType: 'RENTAL', price: '5000.00', dailyPrice: '30.00' }, '30 ر.ع / يوم'],
    ['for rent, with a day that costs nothing', { dealType: 'RENTAL', dailyPrice: '0.00', monthlyPrice: 600 }, '600 ر.ع / شهر'],
    ['for rent with no price', { dealType: 'RENTAL', price: null }, 'اسأل عن السعر'],
    ['for sale with no price', { dealType: 'SALE', price: '0.00' }, 'اسأل عن السعر'],
    ['in dollars', { dealType: 'SALE', price: 12000, currency: 'USD' }, '12,000 $'],
  ])('%s', (_case, row, expected) => {
    expect(lineOf(toCard, row)).toBe(expected)
  })

  it('names no period for a rental that has only one price', () => {
    expect(lineOf(toCard, { dealType: 'RENTAL', price: 5000, dailyPrice: '0.00' })).toBe('5,000 ر.ع')
  })

  it('keeps a period price only when it is above zero', () => {
    expect(toCard({ id: 'x', dailyPrice: '30.00', monthlyPrice: 600 })).toMatchObject({ dailyPrice: 30, monthlyPrice: 600 })
    for (const price of [null, undefined, 0, '0.00', '', 'abc', -5]) {
      const card = toCard({ id: 'x', dailyPrice: price, monthlyPrice: price })
      expect(card.dailyPrice).toBeUndefined()
      expect(card.monthlyPrice).toBeUndefined()
    }
  })
})

describe('a wanted ad shows its budget', () => {
  it.each([
    ['a range', { budgetMin: '1000', budgetMax: '5000' }, '1,000 - 5,000 ر.ع'],
    ['a highest', { budgetMax: '900.00' }, 'حتى 900 ر.ع'],
    ['none', {}, 'اسأل عن السعر'],
  ])('%s', (_case, budget, expected) => {
    expect(lineOf(mapListingToCard, { dealType: 'WANTED', ...budget })).toBe(expected)
    expect(lineOf(mapEquipmentToCard, { dealType: 'WANTED', ...budget })).toBe(expected)
  })
})
