import { isOpenedFromHomeFeed, listingSheetScreenOptions, viaHomeFeed } from '../listingSheetTransition'

describe('listing sheet from the home feed (plan 6.6)', () => {
  it('marks a home push for both object and string hrefs', () => {
    expect(viaHomeFeed('/cars/1')).toBe('/cars/1?via=home')
    expect(viaHomeFeed('/cars/1?x=2')).toBe('/cars/1?x=2&via=home')
    expect(viaHomeFeed({ pathname: '/cars/[id]', params: { id: '1' } })).toEqual({
      pathname: '/cars/[id]',
      params: { id: '1', via: 'home' },
    })
    expect(viaHomeFeed({ pathname: '/cars/[id]', params: { id: '1', x: '2' } })).toEqual({
      pathname: '/cars/[id]',
      params: { id: '1', x: '2', via: 'home' },
    })
  })

  it('rises from the bottom for a home push, at the top level and in a nested stack', () => {
    const sheet = { animation: 'slide_from_bottom', gestureDirection: 'vertical' }
    expect(listingSheetScreenOptions({ id: '1', via: 'home' })).toEqual(sheet)
    expect(listingSheetScreenOptions({ screen: '[id]', params: { id: '1', via: 'home' } })).toEqual(sheet)
  })

  it('keeps the usual transition for every other way in', () => {
    expect(listingSheetScreenOptions({ id: '1' })).toEqual({})
    expect(listingSheetScreenOptions(undefined)).toEqual({})
    expect(listingSheetScreenOptions({ screen: '[id]', params: { id: '1' } })).toEqual({})
    expect(isOpenedFromHomeFeed({ via: 'search' })).toBe(false)
  })
})
