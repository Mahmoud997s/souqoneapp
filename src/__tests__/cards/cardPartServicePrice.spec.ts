import { getPartPriceLabel, getServicePriceLabel } from '../../utils/cardItemHelpers'
import { mapPartToCard, mapServiceToCard } from '../../utils/mappers'

describe('the price line of a part, from the server row', () => {
  it.each([
    ['a number', { price: 1250 }, '1,250 ر.ع'],
    ['a decimal in text', { price: '2500.5' }, '2,500.5 ر.ع'],
    ['dollars', { price: 40, currency: 'USD' }, '40 $'],
    ['zero', { price: 0 }, 'اسأل عن السعر'],
    ['null', { price: null }, 'اسأل عن السعر'],
    ['no price', {}, 'اسأل عن السعر'],
  ])('%s', (_case, row, expected) => {
    expect(getPartPriceLabel(mapPartToCard({ id: 'p1', ...row }))).toBe(expected)
  })
})

describe('the price line of a service, from the server row', () => {
  it.each([
    ['one price', { priceFrom: 20 }, 'من 20 ر.ع'],
    ['a range', { priceFrom: 20, priceTo: 50 }, '20 - 50 ر.ع'],
    ['a highest price under the lowest', { priceFrom: 20, priceTo: 10 }, 'من 20 ر.ع'],
    ['dollars', { priceFrom: 20, priceTo: 50, currency: 'USD' }, '20 - 50 $'],
    ['zero', { priceFrom: 0 }, 'اسأل عن السعر'],
    ['a price by the hour before the others', { pricePerHour: '10', priceFrom: '5' }, 'من 10 ر.ع'],
  ])('%s', (_case, row, expected) => {
    expect(getServicePriceLabel(mapServiceToCard({ id: 's1', ...row }))).toBe(expected)
  })
})

describe('a real price and the words for none', () => {
  it('a part shows its price, and the words only without one', () => {
    expect(getPartPriceLabel({ price: 85, priceText: 'حسب الطلب' })).toBe('85 ر.ع')
    expect(getPartPriceLabel({ price: 0, priceText: 'حسب الطلب' })).toBe('حسب الطلب')
  })

  it('a service does the same', () => {
    expect(getServicePriceLabel({ price: 20, priceText: 'حسب الطلب' })).toBe('من 20 ر.ع')
    expect(getServicePriceLabel({ price: 0, priceText: 'حسب الطلب' })).toBe('حسب الطلب')
  })
})
