import { extractListingOwnerId, isOwnListing } from './isOwnListing'

const ME = 'usr-1'

describe('who published a listing', () => {
  it.each([
    ['userId', { userId: ME }],
    ['sellerId', { sellerId: ME }],
    ['ownerId', { ownerId: ME }],
    ['authorId', { authorId: ME }],
    ['the user it is written under', { user: { id: ME } }],
    ['the seller it is written under', { seller: { id: ME } }],
    ['an id with spaces round it', { userId: `  ${ME} ` }],
    ['the first name of the owner that says something', { userId: '  ', seller: { id: ME } }],
    ['the id before the person', { userId: ME, user: { id: 'usr-2' } }],
  ])('is read from %s', (_case, listing) => {
    expect(extractListingOwnerId(listing)).toBe(ME)
    expect(isOwnListing(listing, ME)).toBe(true)
    expect(isOwnListing(listing, 'usr-2')).toBe(false)
  })

  it.each([[{ id: 'x' }], [{ user: null }], [{ seller: {} }], [{ userId: 7 }], [null], [undefined], ['text'], [123]])(
    'is nobody for %j',
    (listing) => {
      expect(extractListingOwnerId(listing)).toBeNull()
      expect(isOwnListing(listing, ME)).toBe(false)
    },
  )
})

describe('whether it is the viewer', () => {
  it.each([null, undefined, '', '   '])('is never so for a visitor (%j)', (viewer) => {
    expect(isOwnListing({ userId: ME }, viewer)).toBe(false)
    expect(isOwnListing({ isOwn: true }, viewer)).toBe(false)
  })

  it("goes by the server's own answer first", () => {
    expect(isOwnListing({ isOwn: true, userId: 'usr-2' }, ME)).toBe(true)
    expect(isOwnListing({ isOwn: false, userId: ME }, ME)).toBe(false)
  })

  it('goes by the owner when the server gave no answer', () => {
    expect(isOwnListing({ isOwn: 'yes', userId: 'usr-2' }, ME)).toBe(false)
    expect(isOwnListing({ userId: ME }, ` ${ME} `)).toBe(true)
  })
})
