import { activeKeys, isLeftOut, isSameValue, withFilter, withToggled } from '../model/filterRules'
import type { Filters } from '../model/filters'

const CAMRY: Filters = { brand: 'Toyota', model: 'Camry', trim: 'GLX', price: [null, 5000] }
const SEEB: Filters = { governorate: { id: 1, name: 'مسقط' }, wilaya: { id: 10, name: 'السيب' } }

describe('a filter that changes takes with it what belongs to it', () => {
  it('another brand: the old one’s model and trim go, and the price stays', () => {
    expect(withFilter(CAMRY, 'brand', 'Nissan')).toEqual({ brand: 'Nissan', price: [null, 5000] })
  })
  it('another model: the old one’s trim goes, and the brand stays', () => {
    expect(withFilter(CAMRY, 'model', 'Corolla')).toEqual({ brand: 'Toyota', model: 'Corolla', price: [null, 5000] })
  })
  it('no brand: neither a model nor a trim', () => {
    expect(withFilter(CAMRY, 'brand', undefined)).toEqual({ price: [null, 5000] })
  })
  it('another governorate: the old one’s wilaya goes', () => {
    expect(withFilter(SEEB, 'governorate', { id: 2, name: 'ظفار' })).toEqual({ governorate: { id: 2, name: 'ظفار' } })
  })
})

describe('the kind of ad', () => {
  const sale: Filters = { deal: 'SALE', price: [1000, 3000], condition: 'USED', mileage: [null, 50_000], warranty: 'true', year: [2020, null] }

  it('a price of a sale is not kept for a rental, nor one of a rental for a sale', () => {
    expect(withFilter(sale, 'deal', 'RENTAL')).not.toHaveProperty('price')
    expect(withFilter({ deal: 'RENTAL', price: [null, 15] }, 'deal', undefined)).toEqual({})
  })
  it('from any ad to a sale, the price is still a sale’s', () => {
    expect(withFilter({ price: [1000, 3000] }, 'deal', 'SALE')).toEqual({ deal: 'SALE', price: [1000, 3000] })
  })
  it('a wanted ad has no condition, mileage or warranty to filter by, and a price is a budget', () => {
    const wanted = withFilter(sale, 'deal', 'WANTED')
    expect(wanted).toEqual({ deal: 'WANTED', price: [1000, 3000], year: [2020, null] })
    expect(isLeftOut('condition', wanted)).toBe(true)
    expect(isLeftOut('mileage', wanted)).toBe(true)
    expect(isLeftOut('warranty', wanted)).toBe(true)
    expect(isLeftOut('year', wanted)).toBe(false)
    expect(isLeftOut('condition', sale)).toBe(false)
  })
})

it('a filter tapped twice is off again, whatever kind of value it holds', () => {
  const on = withToggled(withToggled({}, 'bodyType', 'SEDAN'), 'price', [null, 999])
  expect(on).toEqual({ bodyType: 'SEDAN', price: [null, 999] })
  expect(withToggled(withToggled(on, 'bodyType', 'SEDAN'), 'price', [null, 999])).toEqual({})
})

it('a brand in a link may be written in small letters', () => {
  expect(isSameValue('toyota', 'Toyota')).toBe(true)
  expect(isSameValue('toyota', undefined)).toBe(false)
  expect(isSameValue([null, 999], [999, null])).toBe(false)
})

it('the filters that are on stand in one order, however they were chosen', () => {
  expect(activeKeys({ ...SEEB, year: [2020, null], brand: 'Kia', deal: 'SALE' })).toEqual(['deal', 'brand', 'year', 'governorate', 'wilaya'])
})
