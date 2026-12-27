import type { BrowseState } from '../model/filters'
import { readOperatorsRoute, toOperatorsQuery } from '../sections/operators/operatorsRequest'

const sent = (state: Partial<BrowseState>) => JSON.parse(JSON.stringify(toOperatorsQuery({ text: '', filters: {}, sort: null, ...state })))

describe('what the operators page asks the server for', () => {
  it('nothing chosen: nothing but the list', () => {
    expect(sent({})).toEqual({})
  })

  it('everything chosen: each filter under the server’s own name for it', () => {
    const filters = {
      role: 'DRIVER',
      equipmentType: 'LOADER',
      experience: '2-5',
      availableNow: true,
      negotiable: true,
      rate: [25, 40],
      governorate: { id: 1, name: 'مسقط' },
      wilaya: { id: 10, name: 'السيب' },
    } satisfies BrowseState['filters']
    expect(sent({ text: 'شيول', filters })).toEqual({
      search: 'شيول',
      operatorType: 'DRIVER',
      equipmentType: 'LOADER',
      minExperienceYears: 2,
      maxExperienceYears: 5,
      availableNow: true,
      isPriceNegotiable: true,
      minDailyRate: 25,
      maxDailyRate: 40,
      governorateId: 1,
      wilayaId: 10,
    })
  })

  // The server counts whole years, and both ends are in.
  it.each([
    ['under two years', '0-1', { maxExperienceYears: 1 }],
    ['over ten years', '11', { minExperienceYears: 11 }],
  ])('%s', (_case, experience, query) => {
    expect(sent({ filters: { experience } })).toEqual(query)
  })

  it.each([
    ['experience', { sortBy: 'experienceYears', sortOrder: 'desc' }],
    ['cheapest', { sortBy: 'dailyRate', sortOrder: 'asc' }],
    ['dearest', { sortBy: 'dailyRate', sortOrder: 'desc' }],
    ['an order nobody knows', {}],
  ])('ordered by %s', (sort, query) => {
    expect(sent({ sort })).toEqual(query)
  })
})

describe('a link to the page', () => {
  it.each([
    ['a role', { operatorType: 'driver' }, { role: 'DRIVER' }],
    ['a role nobody knows', { operatorType: 'PILOT' }, {}],
    ['who takes work now', { availableNow: 'true' }, { availableNow: true }],
    ['a link that does not ask for them', { availableNow: 'false' }, {}],
    ['a place', { governorateId: '1', governorate: 'مسقط' }, { governorate: { id: 1, name: 'مسقط' } }],
  ])('%s', (_case, params, filters) => {
    expect(JSON.parse(JSON.stringify(readOperatorsRoute(params).filters))).toEqual(filters)
  })
})
