import type { BrowseState } from '../model/filters'
import { readCarsRoute, toCarsQuery } from '../sections/cars/carsRequest'

const asking = (state: Partial<BrowseState>) => toCarsQuery({ text: '', filters: {}, sort: null, ...state })
const sent = (state: Partial<BrowseState>) => JSON.parse(JSON.stringify(asking(state)))

describe('what the cars page asks the server for', () => {
  it('nothing chosen: nothing but the list', () => {
    expect(sent({})).toEqual({})
  })

  it('everything chosen: each filter under the server’s own name for it', () => {
    const filters = {
      deal: 'SALE',
      brand: 'Toyota',
      model: 'Camry',
      trim: 'GLX',
      bodyType: 'SEDAN',
      condition: 'NEW',
      transmission: 'MANUAL',
      fuel: 'PETROL',
      drive: 'AWD',
      governorate: { id: 1, name: 'مسقط' },
      wilaya: { id: 10, name: 'السيب' },
      price: [5000, 15_000],
      year: [2020, 2024],
      mileage: [1000, 50_000],
    } satisfies BrowseState['filters']
    expect(sent({ text: 'كامري', filters, sort: 'priceLow' })).toEqual({
      search: 'كامري',
      dealType: 'SALE',
      make: 'Toyota',
      model: 'Camry',
      trim: 'GLX',
      bodyType: 'SEDAN',
      condition: 'NEW',
      transmission: 'MANUAL',
      fuelType: 'PETROL',
      driveType: 'AWD',
      governorateId: 1,
      wilayaId: 10,
      priceMin: 5000,
      priceMax: 15_000,
      yearMin: 2020,
      yearMax: 2024,
      mileageMin: 1000,
      mileageMax: 50_000,
      sortBy: 'price',
      sortOrder: 'asc',
    })
  })

  it('«مستعمل» stands for every condition but a new car’s', () => {
    expect(sent({ filters: { condition: 'USED' } })).toEqual({ conditions: 'USED,LIKE_NEW,GOOD,FAIR,POOR' })
  })

  it('a range with one side asks for that side alone', () => {
    expect(sent({ filters: { price: [null, 999], year: [2024, null] } })).toEqual({ priceMax: 999, yearMin: 2024 })
  })

  it('an order the page does not know is the server’s own', () => {
    expect(sent({ sort: 'newest' })).toEqual({})
  })
})

describe('a link to the page', () => {
  it.each([
    ['the home’s brand', { brandId: 'b1', make: 'Toyota' }, { brand: 'Toyota' }],
    ['the kind of ad', { dealType: 'rental' }, { deal: 'RENTAL' }],
    ['a kind the cars do not have', { dealType: 'EXCHANGE_ALL' }, {}],
    ['a condition', { condition: 'NEW' }, { condition: 'NEW' }],
    ['an older link', { type: 'used' }, { condition: 'USED' }],
    ['a condition that only the server names', { condition: 'GOOD' }, { condition: 'USED' }],
    ['the same name twice', { make: ['', 'Kia', 'BMW'] }, { brand: 'Kia' }],
    ['names the page does not read', { featured: 'true', isPremium: 'true' }, {}],
  ])('%s', (_case, params, filters) => {
    expect(JSON.parse(JSON.stringify(readCarsRoute(params).filters))).toEqual(filters)
  })

  it('the words to search for, decoded', () => {
    expect(readCarsRoute({ search: encodeURIComponent('لاند كروزر') }).text).toBe('لاند كروزر')
  })
})
