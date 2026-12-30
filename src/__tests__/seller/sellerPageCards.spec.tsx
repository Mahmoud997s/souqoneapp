import '@shopify/flash-list/jestSetup'
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react-native'
import { SellerPage } from '../../features/seller/pages/SellerPage'
import { mapListingToCard } from '../../utils/mappers'

jest.mock('expo-router', () => {
  const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn() }
  return { router, useRouter: () => router }
})
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(async () => ({ data: [] })) } }))
jest.mock('../../api/chat', () => ({ chatApi: {} }))
jest.mock('../../api/moderation', () => ({ moderationApi: {} }))
jest.mock('../../components/moderation', () => ({ ReportSheet: () => null }))
jest.mock('../../hooks/useProfile', () => ({
  usePublicProfile: () => ({
    data: {
      id: 'seller-1',
      displayName: 'بائع السوق',
      _count: { listings: 100, busListings: 0, equipmentListings: 0, operatorListings: 0, spareParts: 0, carServices: 0, driverJobs: 0 },
    },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
}))
const mockCards = Array.from({ length: 100 }, (_, index) => ({ id: `car-${index}` }))
let mockPage: unknown
jest.mock('../../hooks/public-profile/usePublicProfileCars', () => ({ usePublicProfileCars: () => mockPage }))
jest.mock('../../hooks/public-profile/usePublicProfileBuses', () => ({ usePublicProfileBuses: () => ({}) }))
jest.mock('../../hooks/public-profile/usePublicProfileEquipment', () => ({ usePublicProfileEquipment: () => ({}) }))
jest.mock('../../hooks/public-profile/usePublicProfileParts', () => ({ usePublicProfileParts: () => ({}) }))
jest.mock('../../hooks/public-profile/usePublicProfileServices', () => ({ usePublicProfileServices: () => ({}) }))
jest.mock('../../store/authStore', () => ({
  useAuthStore: (select: (state: { user: null; isLoading: boolean }) => unknown) => select({ user: null, isLoading: false }),
}))

it('draws only the cards near the screen out of 100 ads', async () => {
  const cards = mockCards.map(({ id }) => mapListingToCard({ id, title: id }))
  mockPage = { data: { pages: [{ data: cards }] }, isLoading: false, isError: false }

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <SellerPage userId="seller-1" autoChat={false} />
    </QueryClientProvider>,
  )

  const drawn = screen.getAllByTestId('listing-card-open', { includeHiddenElements: true }).length
  // Printed for the report: the page before this change drew all 100.
  process.stdout.write(`seller page: ${drawn} of 100 cards drawn\n`)
  expect(drawn).toBeGreaterThan(0)
  expect(drawn).toBeLessThan(20)
})
