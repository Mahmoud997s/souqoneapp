import { searchCards } from '../../utils/search/searchCards'

const shown = (hits: Parameters<typeof searchCards>[0]) => searchCards(hits).map(({ contactEntityType, id }) => [contactEntityType, id])

describe('the cards of a search answer', () => {
  let warn: jest.SpyInstance
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  })
  afterEach(() => warn.mockRestore())

  it('leaves out what the app has no section for, and logs each such type once', () => {
    const hits = [
      { _entityType: 'jobs', id: 'j1' },
      { _entityType: 'listings', id: 'c1' },
      { _entityType: 'jobs', id: 'j2' },
      { id: 'no-type' },
      null,
    ]
    expect(shown(hits)).toEqual([['LISTING', 'c1']])
    expect(warn).toHaveBeenCalledTimes(2)
  })

  it('shows an ad that came twice once, and two sections that share an id both', () => {
    const hits = [
      { _entityType: 'listings', id: '1' },
      { _entityType: 'parts', id: '1' },
      { entityType: 'car', id: '1' },
    ]
    expect(shown(hits)).toEqual([
      ['LISTING', '1'],
      ['SPARE_PART', '1'],
    ])
  })
})
