import { activeKeys, isChosen, isLeftOut, isSameValue, withAnswer, withFilter, withToggled } from '../model/filterRules'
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

describe('where the phone is and a governorate', () => {
  const NEAR: Filters = { nearMe: { lat: 23.61, lng: 58.47 } }

  it('each takes the place of the other, with its wilaya', () => {
    expect(withFilter(SEEB, 'nearMe', NEAR.nearMe)).toEqual(NEAR)
    expect(withFilter(NEAR, 'governorate', { id: 2, name: 'ظفار' })).toEqual({ governorate: { id: 2, name: 'ظفار' } })
  })
  it('every governorate is no place at all', () => {
    expect(withFilter(NEAR, 'governorate', undefined)).toEqual({})
  })
  it('two places of the phone are one filter only when they are the same place', () => {
    expect(isSameValue(NEAR.nearMe, { lat: 23.61, lng: 58.47 })).toBe(true)
    expect(isSameValue(NEAR.nearMe, { lat: 17.02, lng: 54.09 })).toBe(false)
  })
})

describe('a filter with many answers', () => {
  const TWO: Filters = { serviceType: 'CLEANING', specialties: ['STEAM_WASH', 'PPF_PROTECTION'] }

  it('takes each answer beside the others, and gives it back when it is tapped again', () => {
    const one = withAnswer({ serviceType: 'CLEANING' }, 'specialties', 'STEAM_WASH')
    expect(withAnswer(one, 'specialties', 'PPF_PROTECTION')).toEqual(TWO)
    expect(isChosen(TWO, 'specialties', 'PPF_PROTECTION')).toBe(true)
    expect(withAnswer(TWO, 'specialties', 'STEAM_WASH')).toEqual({ serviceType: 'CLEANING', specialties: ['PPF_PROTECTION'] })
  })
  it('with its last answer gone, is off', () => {
    expect(withAnswer({ specialties: ['STEAM_WASH'] }, 'specialties', 'STEAM_WASH')).toEqual({})
  })
  it('the specialties go with the service they are of', () => {
    expect(withFilter(TWO, 'serviceType', 'TOWING')).toEqual({ serviceType: 'TOWING' })
  })
  it('a filter with one answer still has one', () => {
    expect(withAnswer({ serviceType: 'CLEANING' }, 'serviceType', 'TOWING')).toEqual({ serviceType: 'TOWING' })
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
