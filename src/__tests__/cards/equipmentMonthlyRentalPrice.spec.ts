/**
 * An equipment rental that has only a monthly price. The raw row (search) already shows
 * "450 ر.ع / شهر"; mapped equipment cards (home, equipment browse, my listings, public profile)
 * must show the same, not "اسأل عن السعر". Same rule as `mapListingToCard` for cars.
 */
import { getCardModel } from '../../components/cards/model/cardModel'
import { mapEquipmentToCard } from '../../utils/mappers'

type Row = Record<string, unknown>

const rental = (o: Row): Row => ({
  id: 'e1', title: 'حفار كاتربيلر', price: 0, currency: 'OMR', dealType: 'RENTAL', images: [], ...o,
})

const priceOnCard = (row: Row) => getCardModel(mapEquipmentToCard(row)).priceLabel

describe('equipment rental with a monthly price only', () => {
  it('the mapper keeps the monthly price', () => {
    const card = mapEquipmentToCard(rental({ dailyPrice: null, monthlyPrice: 450 }))
    expect(card.price).toBe(450)
    expect(card.priceLabel).toBe('شهر')
    expect(card.priceText).toBeUndefined()
  })

  it('the card says the monthly price', () => {
    expect(priceOnCard(rental({ dailyPrice: null, monthlyPrice: '450' }))).toBe('450 ر.ع / شهر')
  })

  it('the legacy RENTAL type reads the monthly price too', () => {
    const card = mapEquipmentToCard(rental({ dealType: 'RENTAL', monthlyPrice: 450 }))
    expect(card.price).toBe(450)
    expect(card.priceLabel).toBe('شهر')
  })

  it('the daily price still wins when both are set', () => {
    expect(priceOnCard(rental({ dailyPrice: 15, monthlyPrice: 300 }))).toBe('15 ر.ع / يوم')
  })

  it('daily and monthly prices take precedence over main price for RENTAL', () => {
    const card = mapEquipmentToCard(rental({ price: 30, dailyPrice: 25, monthlyPrice: 450 }))
    expect(card.price).toBe(25)
    expect(card.priceLabel).toBe('يوم')
  })

  it('a sale never reads the monthly price', () => {
    const card = mapEquipmentToCard(rental({ dealType: 'SALE', monthlyPrice: 450 }))
    expect(card.price).toBeUndefined()
    expect(card.priceText).toBe('اسأل عن السعر')
  })

  it('a wanted request keeps its budget and ignores the monthly price', () => {
    const card = mapEquipmentToCard(rental({ dealType: 'WANTED', monthlyPrice: 450 }))
    expect(card.priceLabel).toBeUndefined()
    expect(card.price).toBeUndefined()
  })
})
