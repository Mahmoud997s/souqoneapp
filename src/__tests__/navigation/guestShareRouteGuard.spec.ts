import { isPublicGuestAllowedRoute } from '../../navigation/listingRoutes'

describe('D-515 G2 isPublicGuestAllowedRoute (N14)', () => {
  it.each([
    '/s/car/123',
    '/s/bus/456',
    '/cars/123',
    '/buses/456',
    '/equipment/789',
    '/equipment/operators/op-1',
    '/parts/p-1',
    '/services/s-1',
    '/listings/999',
    '/profile/seller-1',
  ])('allows unauthenticated guest deep-link access to %s', (pathname) => {
    expect(isPublicGuestAllowedRoute(pathname)).toBe(true)
  })

  it.each([
    '/cars/new',
    '/cars/drafts',
    '/buses/edit/123',
    '/equipment/operators/add',
    '/profile/settings',
    '/profile/my-listings',
    '/profile/delete-account',
    '/chat/room-1',
    '/admin/reports',
    '/',
  ])('blocks unauthenticated non-guest access to %s', (pathname) => {
    expect(isPublicGuestAllowedRoute(pathname)).toBe(false)
  })
})
