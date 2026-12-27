/**
 * A car rental that has only a monthly price. Cars browse (raw row) shows "320 ر.ع / شهر";
 * mapped cars (home, my listings, public profile) must show the same, not "اسأل عن السعر".
 * Buses already read the monthly price in `mapBusToCard`.
 */
import { getCardModel } from '../../components/cards/model/cardModel'
import { mapListingToCard } from '../../utils/mappers'

type Row = Record<string, unknown>

const rental = (o: Row): Row => ({
  id: 'm1', title: 'هوندا سيتي', price: 0, currency: 'OMR', dealType: 'RENTAL', images: [], ...o,
})

const priceOnCard = (row: Row) => getCardModel(mapListingToCard(row)).priceLabel

describe('car rental with a monthly price only', () => {
  it('the mapper keeps the monthly price', () => {
    const card = mapListingToCard(rental({ dailyPrice: null, monthlyPrice: 320 }))
    expect(card.price).toBe(320)
    expect(card.priceLabel).toBe('شهر')
    expect(card.priceText).toBeUndefined()
  })

  it('the card says the monthly price', () => {
    expect(priceOnCard(rental({ dailyPrice: null, monthlyPrice: '320' }))).toBe('320 ر.ع / شهر')
  })

  it('the daily price still wins when both are set', () => {
    expect(priceOnCard(rental({ dailyPrice: 15, monthlyPrice: 300 }))).toBe('15 ر.ع / يوم')
  })

  it('daily and monthly prices take precedence over main price for RENTAL', () => {
    const card = mapListingToCard(rental({ price: 20, dailyPrice: 18, monthlyPrice: 300 }))
    expect(card.price).toBe(18)
    expect(card.priceLabel).toBe('يوم')
  })

  it('a sale never reads the monthly price', () => {
    const card = mapListingToCard(rental({ dealType: 'SALE', monthlyPrice: 300 }))
    expect(card.price).toBeUndefined()
    expect(card.priceText).toBe('اسأل عن السعر')
  })
})
