import type { BrowseState } from '../model/filters'
import { readBusesRoute, toBusesQuery } from '../sections/buses/busesRequest'

const sent = (state: Partial<BrowseState>) =>
  JSON.parse(JSON.stringify(toBusesQuery({ text: '', filters: {}, sort: null, ...state })))

describe('what the buses page asks the server for', () => {
  it('nothing chosen: nothing but the list', () => {
    expect(sent({})).toEqual({})
  })

  it('everything chosen: each filter under the server’s own name for it', () => {
    const filters = {
      deal: 'RENTAL',
      brand: 'Yutong',
      busType: 'LARGE_BUS',
      condition: 'USED',
      transmission: 'MANUAL',
      fuel: 'DIESEL',
      capacity: '45',
      premium: true,
      governorate: { id: 1, name: 'مسقط' },
      wilaya: { id: 10, name: 'السيب' },
      price: [50, 99],
      year: [2020, 2024],
    } satisfies BrowseState['filters']
    expect(sent({ text: 'يوتونج', filters, sort: 'price_asc' })).toEqual({
      search: 'يوتونج',
      dealType: 'RENTAL',
      make: 'Yutong',
      busType: 'LARGE_BUS',
      condition: 'USED',
      transmission: 'MANUAL',
      fuelType: 'DIESEL',
      minCapacity: 45,
      isPremium: true,
      governorateId: 1,
      wilayaId: 10,
      minPrice: 50,
      maxPrice: 99,
      yearMin: 2020,
      yearMax: 2024,
      sort: 'price_asc',
    })
  })

  it.each([
    ['a sale is of the bus alone', 'SALE', { dealType: 'SALE', hasContract: false }],
    ['a sale with a contract', 'SALE_WITH_CONTRACT', { dealType: 'SALE', hasContract: true }],
    ['a rental says nothing of a contract', 'RENTAL', { dealType: 'RENTAL' }],
  ])('%s', (_case, deal, query) => {
    expect(sent({ filters: { deal } })).toEqual(query)
  })

  it.each(['newest', 'cheapest'])('the order «%s» is left to the server', (sort) => {
    expect(sent({ sort })).toEqual({})
  })
})

describe('a link to the page', () => {
  it.each([
    ['the kind of ad', { dealType: 'rental' }, { deal: 'RENTAL' }],
    ['a sale with a contract', { dealType: 'SALE', hasContract: 'true' }, { deal: 'SALE_WITH_CONTRACT' }],
    ['a sale', { dealType: 'SALE', hasContract: 'false' }, { deal: 'SALE' }],
    ['a kind the buses do not have', { dealType: 'WANTED' }, {}],
    ['a condition', { condition: 'used' }, { condition: 'USED' }],
    ['a condition the page does not offer', { condition: 'POOR' }, {}],
    ['the premium ones', { isPremium: 'true' }, { premium: true }],
    ['the premium ones, by their older name', { featured: 'true' }, { premium: true }],
    ['not the premium ones alone', { isPremium: 'false' }, {}],
  ])('%s', (_case, params, filters) => {
    expect(JSON.parse(JSON.stringify(readBusesRoute(params).filters))).toEqual(filters)
  })

  it('the words to search for, decoded', () => {
    expect(readBusesRoute({ search: encodeURIComponent('باص مدرسة') }).text).toBe('باص مدرسة')
  })
})
