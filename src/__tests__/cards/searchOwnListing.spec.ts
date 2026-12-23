import { mapListingToCard } from '../../utils/mappers'
import { isOwnListing } from '../../utils/isOwnListing'

const ME = 'u-me'

/**
 * A search hit as the backend sends it: no ownerId / userId / sellerId, boolean isOwn.
 */
const carHit = (isOwn: boolean) => ({
  id: 'car-1', title: 'تويوتا كامري', price: 5000, dealType: 'SALE', images: [], _entityType: 'listings', isOwn,
})

describe('isOwnListing reads the backend isOwn flag', () => {
  it('a search hit with isOwn true is yours', () => {
    expect(isOwnListing(carHit(true), ME)).toBe(true)
    expect(isOwnListing(mapListingToCard(carHit(true)), ME)).toBe(true)
  })

  it('a search hit with isOwn false is not yours', () => {
    expect(isOwnListing(carHit(false), ME)).toBe(false)
    expect(isOwnListing(mapListingToCard(carHit(false)), ME)).toBe(false)
  })

  it('logged out never counts as yours, even with isOwn true', () => {
    expect(isOwnListing(carHit(true), null)).toBe(false)
    expect(isOwnListing(carHit(true), '')).toBe(false)
  })

  it('a non-boolean isOwn is ignored and the owner id still decides', () => {
    expect(isOwnListing({ id: 'x', isOwn: 'true', userId: 'someone-else' }, ME)).toBe(false)
    expect(isOwnListing({ id: 'x', isOwn: 'yes', userId: ME }, ME)).toBe(true)
  })

  it('rows with an owner id and no isOwn work as before', () => {
    expect(isOwnListing({ id: 'x', userId: ME }, ME)).toBe(true)
    expect(isOwnListing({ id: 'x', raw: { sellerId: 'other' } }, ME)).toBe(false)
  })
})
