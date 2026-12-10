import React from 'react'
import { render } from '@testing-library/react-native'
import PublicProfileScreen from '../[userId]'

const mockProfileState: { current: Record<string, unknown> } = { current: { data: undefined, isLoading: true, isError: false, error: null, refetch: jest.fn() } }

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() }, useLocalSearchParams: () => ({ userId: 'u1' }) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('react-native-svg', () => { const R = require('react'); const { View } = require('react-native'); const c = () => (p: any) => R.createElement(View, { testID: p.testID }, p.children); return { Svg: c(), Defs: c(), RadialGradient: c(), Rect: c(), Stop: c() } })
jest.mock('@tanstack/react-query', () => ({ QueryClientContext: require('react').createContext(undefined) }))
jest.mock('../../../src/api/chat', () => ({ chatApi: {} }))
jest.mock('../../../src/api/moderation', () => ({ moderationApi: {} }))
jest.mock('../../../src/components/profile/public-profile/PublicProfileHero', () => ({ PublicProfileHero: () => null }))
jest.mock('../../../src/components/profile/public-profile/PublicProfileTabs', () => ({ PublicProfileTabs: () => null }))
jest.mock('../../../src/components/profile/public-profile/PublicProfileSectionList', () => ({ PublicProfileSectionList: () => null }))
jest.mock('../../../src/components/profile/public-profile/PublicProfileTopBar', () => ({ PublicProfileTopBar: () => null }))
jest.mock('../../../src/components/moderation', () => ({ ReportSheet: () => null }))
jest.mock('../../../src/components/ui/SupportHelpButton', () => ({ SupportHelpButton: () => null }))
jest.mock('../../../src/components/ui/SkeletonCard', () => ({ SkeletonCard: () => null }))
const mockQ = { data: undefined, isLoading: false, isError: false }
jest.mock('../../../src/hooks/public-profile/usePublicProfileCars', () => ({ usePublicProfileCars: () => mockQ }))
jest.mock('../../../src/hooks/public-profile/usePublicProfileBuses', () => ({ usePublicProfileBuses: () => mockQ }))
jest.mock('../../../src/hooks/public-profile/usePublicProfileEquipment', () => ({ usePublicProfileEquipment: () => mockQ }))
jest.mock('../../../src/hooks/public-profile/usePublicProfileParts', () => ({ usePublicProfileParts: () => mockQ }))
jest.mock('../../../src/hooks/public-profile/usePublicProfileServices', () => ({ usePublicProfileServices: () => mockQ }))
jest.mock('../../../src/hooks/useProfile', () => ({ usePublicProfile: () => mockProfileState.current }))
jest.mock('../../../src/hooks/listing-detail/useSellerReviewSummary', () => ({ useSellerReviewSummary: () => ({ averageRating: 0, reviewCount: 0 }) }))
jest.mock('../../../src/hooks/useModeration', () => ({ BLOCKED_USERS_QUERY_KEY: ['b'] }))
jest.mock('../../../src/store/authStore', () => ({ useAuthStore: () => ({ user: null, isLoading: false }) }))

const profile = { id: 'u1', username: 'x', displayName: 'X', reviewCount: 0, _count: { listings: 1, busListings: 0, equipmentListings: 0, spareParts: 0, carServices: 0 } }

it('seller profile survives loading -> loaded (hooks order, first visit with nothing cached)', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {})
  mockProfileState.current = { data: undefined, isLoading: true, isError: false, error: null, refetch: jest.fn() }
  const view = await render(<PublicProfileScreen />)
  mockProfileState.current = { data: profile, isLoading: false, isError: false, error: null, refetch: jest.fn() }
  let err: unknown = null
  try { await view.rerender(<PublicProfileScreen />) } catch (e) { err = e }
  spy.mockRestore()
  expect(err).toBeNull()
  expect(view.queryByTestId('public-profile-top-glow')).toBeTruthy()
})
