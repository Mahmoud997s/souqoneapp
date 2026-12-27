import type { BrowseState } from '../model/filters'
import { readPartsRoute, toPartsQuery } from '../sections/parts/partsRequest'

const sent = (state: Partial<BrowseState>) => JSON.parse(JSON.stringify(toPartsQuery({ text: '', filters: {}, sort: null, ...state })))

describe('what the parts page asks the server for', () => {
  it('nothing chosen: nothing but the list', () => {
    expect(sent({})).toEqual({})
  })

  it('everything chosen: each filter under the server’s own name for it', () => {
    const filters = {
      deal: 'SALE',
      original: 'true',
      partCategory: 'BRAKES',
      brand: 'Toyota',
      condition: 'REFURBISHED',
      warranty: 'false',
      vehicleType: 'BUS',
      partNumber: ' 04465-60340',
      governorate: { id: 1, name: 'مسقط' },
      wilaya: { id: 10, name: 'السيب' },
      price: [20, 50],
    } satisfies BrowseState['filters']
    expect(sent({ text: 'فحمات', filters, sort: 'priceLow' })).toEqual({
      search: 'فحمات',
      dealType: 'SALE',
      isOriginal: true,
      partCategory: 'BRAKES',
      make: 'Toyota',
      condition: 'REFURBISHED',
      hasWarranty: false,
      compatibleVehicleType: 'BUS',
      partNumber: '04465-60340',
      governorateId: 1,
      wilayaId: 10,
      minPrice: 20,
      maxPrice: 50,
      sortBy: 'price',
      sortOrder: 'asc',
    })
  })

  it.each(['newest', 'yearNew'])('the order «%s» is left to the server', (sort) => {
    expect(sent({ sort })).toEqual({})
  })
})

describe('a link to the page', () => {
  it.each([
    ['the kind of ad', { dealType: 'wanted' }, { deal: 'WANTED' }],
    ['a kind the parts do not have', { dealType: 'RENTAL' }, {}],
    ['the genuine ones', { isOriginal: 'true' }, { original: 'true' }],
    ['the others', { isOriginal: 'false' }, { original: 'false' }],
    ['neither yes nor no', { isOriginal: 'maybe' }, {}],
    ['a category', { category: 'tires' }, { partCategory: 'TIRES' }],
    ['a category nobody knows', { category: 'WINGS' }, {}],
    ['a brand and a condition', { make: 'Toyota', condition: 'USED' }, { brand: 'Toyota', condition: 'USED' }],
    ['a part’s number', { partNumber: '04465-60340' }, { partNumber: '04465-60340' }],
    ['a price from nothing', { priceMin: '0', priceMax: '49.5' }, { price: [0, 49.5] }],
    ['a price with one end', { priceMax: '20' }, { price: [null, 20] }],
    ['a price that is no number', { priceMin: 'cheap', priceMax: '-5' }, {}],
  ])('%s', (_case, params, filters) => {
    expect(JSON.parse(JSON.stringify(readPartsRoute(params).filters))).toEqual(filters)
  })

  it('the words to search for, decoded', () => {
    expect(readPartsRoute({ q: encodeURIComponent('فحمات أمامية') }).text).toBe('فحمات أمامية')
  })
})
