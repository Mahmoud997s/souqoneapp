/**
 * Search hits carry no owner id: the backend strips `ownerId` and sends `isOwn` for the
 * logged-in viewer (souqOneOm apps/api/src/search/search-documents.ts). The card used to
 * guess ownership from owner ids only, so your own listing in search showed the heart.
 * It must read `isOwn`, the same way the owner-id check hides the heart elsewhere.
 */
import React from 'react'
import { render, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CarCard } from '../../components/cars/CarCard'
import { EquipCard } from '../../components/cards/EquipCard'
import { mapEquipmentToCard, mapListingToCard } from '../../utils/mappers'
import { isOwnListing } from '../../utils/isOwnListing'
import { useAuthStore } from '../../store/authStore'

jest.mock('expo-image', () => ({ Image: () => <></> }))
jest.mock('expo-blur', () => ({ BlurView: ({ children }: { children: React.ReactNode }) => <>{children}</> }))
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  router: { push: jest.fn(), back: jest.fn() },
}))
jest.mock('../../api/favorites', () => ({
  favoritesApi: {
    add: jest.fn(),
    getAll: jest.fn().mockResolvedValue({ data: [] }),
    check: jest.fn().mockResolvedValue({ data: { favorited: false } }),
  },
}))
jest.mock('../../store/authStore', () => ({ useAuthStore: jest.fn() }))

const ME = 'u-me'

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

/**
 * A search hit as the backend sends it: no ownerId / userId / sellerId, boolean isOwn.
 * Mine and theirs get different ids so no card-level cache keyed by id is shared.
 */
const carHit = (isOwn: boolean) => ({
  id: isOwn ? 'car-mine' : 'car-theirs', title: 'تويوتا كامري', price: 5000, listingType: 'SALE', images: [], _entityType: 'listings', isOwn,
})
const equipHit = (isOwn: boolean) => ({
  id: isOwn ? 'eq-mine' : 'eq-theirs', title: 'حفار', price: 9000, listingType: 'EQUIPMENT_SALE', images: [], _entityType: 'equipment', isOwn,
})

beforeEach(() => {
  jest.mocked(useAuthStore).mockReturnValue({ isLoggedIn: true, user: { id: ME } } as never)
})
afterEach(cleanup)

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

describe('search cards hide the heart on your own listing', () => {
  const cards = {
    car: (own: boolean) => <CarCard item={mapListingToCard(carHit(own)) as never} onPress={jest.fn()} />,
    equipment: (own: boolean) => <EquipCard item={mapEquipmentToCard(equipHit(own)) as never} onPress={jest.fn()} />,
  }

  it.each(Object.keys(cards) as (keyof typeof cards)[])('%s: no heart when isOwn is true', async (name) => {
    const view = await render(cards[name](true), { wrapper })
    expect(view.queryByTestId('listing-card-favorite')).toBeNull()
  })

  it.each(Object.keys(cards) as (keyof typeof cards)[])('%s: heart when isOwn is false', async (name) => {
    const view = await render(cards[name](false), { wrapper })
    expect(view.queryByTestId('listing-card-favorite')).not.toBeNull()
  })
})
