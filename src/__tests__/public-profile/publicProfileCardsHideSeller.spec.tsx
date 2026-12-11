/**
 * On a seller's public profile every card belongs to the same seller, whose name and photo are
 * already at the top of the page. Mahmoud chose (Dec 11) to hide the seller row on these cards,
 * the same way search does. This spec renders the real cards through the profile list.
 */
import React from 'react'
import { render, screen } from '@testing-library/react-native'
import { PublicProfileSectionList } from '../../components/profile/public-profile/PublicProfileSectionList'
import { ListingCardByType } from '../../components/profile/ListingCardByType'
import type { PublicProfileListingVertical } from '../../hooks/public-profile/publicProfileKeys'
import type { UnifiedCardItem } from '../../types/unified-card.types'

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) => ReactLib.createElement(RNView, { testID: `icon-${String(props.name)}` }),
    MaterialCommunityIcons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `m-icon-${String(props.name)}` }),
  }
})
jest.mock('expo-glass-effect', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  const Glass = (props: Record<string, unknown>) => ReactLib.createElement(RNView, props)
  return {
    GlassView: Glass,
    GlassContainer: Glass,
    isLiquidGlassAvailable: () => false,
    isGlassEffectAPIAvailable: () => false,
  }
})
jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return { BlurView: (props: Record<string, unknown>) => ReactLib.createElement(RNView, props) }
})
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))
const mockAuth = { user: { id: 'viewer-1' }, isLoggedIn: true }
jest.mock('../../store/authStore', () => ({
  useAuthStore: Object.assign(() => mockAuth, { getState: () => mockAuth }),
}))
jest.mock('../../features/favorites/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({ isFavorite: false, toggle: jest.fn() }),
}))
jest.mock('../../hooks/useStartChat', () => ({
  useStartChat: () => ({ startChat: jest.fn(() => Promise.resolve(null)) }),
}))
jest.mock('../../hooks/useMakesCatalog', () => ({ useMakesCatalog: () => [] }))

const sellerItem: UnifiedCardItem = {
  id: 'listing-1',
  title: 'إعلان من صفحة البائع',
  images: [],
  sellerId: 'seller-9',
  sellerName: 'متجر النور',
  isVerified: true,
}

const verticals: PublicProfileListingVertical[] = ['car', 'bus', 'equipment', 'part', 'service']

function renderProfileList(vertical: PublicProfileListingVertical) {
  return render(
    <PublicProfileSectionList
      vertical={vertical}
      items={[sellerItem]}
      isLoading={false}
      isError={false}
      isRefreshing={false}
      isFetchingNextPage={false}
      hasNextPage={false}
      onRefresh={jest.fn()}
      onRetry={jest.fn()}
      onLoadMore={jest.fn()}
      onPressItem={jest.fn()}
    />,
  )
}

describe('public profile cards hide the seller row (same as search)', () => {
  it.each(verticals)('the %s card on a public profile shows no seller name, photo or verified mark', async (vertical) => {
    await renderProfileList(vertical)
    expect(screen.getByText('إعلان من صفحة البائع')).toBeTruthy()
    expect(screen.queryByText('متجر النور')).toBeNull()
    expect(screen.queryByTestId('listing-card-seller-row')).toBeNull()
    expect(screen.queryByTestId('listing-card-seller-line')).toBeNull()
    expect(screen.queryByTestId('listing-card-seller-photo')).toBeNull()
    expect(screen.queryByTestId('listing-card-seller-initial')).toBeNull()
  })

  it('the same card outside the profile still shows the seller (the fixture really carries one)', async () => {
    await render(<ListingCardByType vertical="car" item={sellerItem} onPress={jest.fn()} />)
    expect(screen.getByText('متجر النور')).toBeTruthy()
  })
})
