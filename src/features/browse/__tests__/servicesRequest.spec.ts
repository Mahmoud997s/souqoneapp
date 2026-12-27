import type { BrowseState } from '../model/filters'
import { readServicesRoute, toServicesQuery } from '../sections/services/servicesRequest'

const sent = (state: Partial<BrowseState>) => JSON.parse(JSON.stringify(toServicesQuery({ text: '', filters: {}, sort: null, ...state })))

describe('what the services page asks the server for', () => {
  it('nothing chosen: nothing but the list', () => {
    expect(sent({})).toEqual({})
  })

  it('everything chosen: each filter under the server’s own name for it', () => {
    const filters = {
      provider: 'MOBILE',
      serviceType: 'CLEANING',
      specialties: ['STEAM_WASH', 'PPF_PROTECTION'],
      openNow: true,
      comesToYou: true,
      governorate: { id: 1, name: 'مسقط' },
      wilaya: { id: 10, name: 'السيب' },
    } satisfies BrowseState['filters']
    expect(sent({ text: 'غسيل', filters })).toEqual({
      search: 'غسيل',
      providerType: 'MOBILE',
      serviceType: 'CLEANING',
      specializations: ['STEAM_WASH', 'PPF_PROTECTION'],
      isOpenNow: true,
      isHomeService: true,
      governorateId: 1,
      wilayaId: 10,
    })
  })

  it('near the phone: ten kilometres round it', () => {
    expect(sent({ filters: { nearMe: { lat: 23.61, lng: 58.47 } } })).toEqual({ latitude: 23.61, longitude: 58.47, radiusKm: 10 })
  })
})

describe('a link to the page', () => {
  const MUSCAT = { id: 1, name: 'مسقط' }
  it.each([
    ['a kind of service', { serviceType: 'towing' }, { serviceType: 'TOWING' }],
    ['a kind nobody knows', { serviceType: 'FLYING' }, {}],
    ['who gives it', { providerType: 'COMPANY' }, { provider: 'COMPANY' }],
    ['a service that comes to you', { isHomeService: 'true' }, { comesToYou: true }],
    ['one that does not say so', { isHomeService: 'false' }, {}],
    ['the place of the home', { governorateId: '1', governorate: 'مسقط', wilayaId: '7', wilaya: 'السيب' }, { governorate: MUSCAT, wilaya: { id: 7, name: 'السيب' } }],
    ['a place with no name', { governorateId: '1' }, { governorate: { id: 1, name: 'الموقع' } }],
    ['a wilaya with no governorate', { wilayaId: '7', wilaya: 'السيب' }, {}],
    ['a place that is no number', { governorateId: 'muscat' }, {}],
  ])('%s', (_case, params, filters) => {
    expect(JSON.parse(JSON.stringify(readServicesRoute(params).filters))).toEqual(filters)
  })

  it('the words to search for, decoded', () => {
    expect(readServicesRoute({ q: encodeURIComponent('سطحة في السيب') }).text).toBe('سطحة في السيب')
  })
})
