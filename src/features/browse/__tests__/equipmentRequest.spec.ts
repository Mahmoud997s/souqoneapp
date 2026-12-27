import type { BrowseState } from '../model/filters'
import { readEquipmentRoute, toEquipmentQuery } from '../sections/equipment/equipmentRequest'

const sent = (state: Partial<BrowseState>) =>
  JSON.parse(JSON.stringify(toEquipmentQuery({ text: '', filters: {}, sort: null, ...state })))

describe('what the equipment page asks the server for', () => {
  it('nothing chosen: nothing but the list', () => {
    expect(sent({})).toEqual({})
  })

  it('everything chosen: each filter under the server’s own name for it', () => {
    const filters = {
      deal: 'SALE',
      equipmentType: 'EXCAVATOR',
      brand: 'Komatsu',
      condition: 'LIKE_NEW',
      hours: '3000',
      governorate: { id: 1, name: 'مسقط' },
      wilaya: { id: 10, name: 'السيب' },
      price: [5000, 9999],
      year: [2020, 2024],
    } satisfies BrowseState['filters']
    expect(sent({ text: 'حفار', filters, sort: 'views_desc' })).toEqual({
      search: 'حفار',
      dealType: 'SALE',
      equipmentType: 'EXCAVATOR',
      make: 'Komatsu',
      condition: 'LIKE_NEW',
      hoursUsedMax: 2999,
      governorateId: 1,
      wilayaId: 10,
      minPrice: 5000,
      maxPrice: 9999,
      yearMin: 2020,
      yearMax: 2024,
      sortBy: 'views_desc',
    })
  })

  it.each(['newest', 'cheapest'])('the order «%s» is left to the server', (sort) => {
    expect(sent({ sort })).toEqual({})
  })
})

describe('a link to the page', () => {
  it.each([
    ['the kind of ad', { dealType: 'wanted' }, { deal: 'WANTED' }],
    ['a kind the machines do not have', { dealType: 'EXCHANGE' }, {}],
    ['the kind of machine', { equipmentType: 'forklift' }, { equipmentType: 'FORKLIFT' }],
    ['a machine nobody knows', { equipmentType: 'ROCKET' }, {}],
    ['a condition', { type: 'used' }, { condition: 'USED' }],
  ])('%s', (_case, params, filters) => {
    expect(JSON.parse(JSON.stringify(readEquipmentRoute(params).filters))).toEqual(filters)
  })

  it('the words to search for, decoded', () => {
    expect(readEquipmentRoute({ search: encodeURIComponent('رافعة شوكية') }).text).toBe('رافعة شوكية')
  })
})
