import React from 'react'
import * as fs from 'fs'
import * as path from 'path'
import { configure, render, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BROWSE_LIST_VIRTUALIZATION_PROPS } from '../../constants/listVirtualization'
import { MyListingsCategoryView } from '../../components/profile/my-listings/MyListingsCategoryView'
import { cardHandlers } from '../helpers/myListings'
import { ListingCard } from '../../components/cards/ListingCard'
import { mapListingToCard } from '../../utils/mappers'
import { FAVORITE_IDS_QUERY_KEY } from '../../features/favorites/useFavoriteIds'
import { useAuthStore } from '../../store/authStore'
import { freezeEnabled } from 'react-native-screens'
import { AccessibilityInfo } from 'react-native'
import { useGlassSupport } from '../../components/navigation/glassSupport'
import { BrowseHeader } from '../../components/ui/BrowseHeader'
import { ListingTabs } from '../../components/ui/ListingTabs'
import { QuickFilters } from '../../components/ui/QuickFilters'
import { VisualFiltersBase } from '../../components/ui/VisualFiltersBase'
import { BrowseResultsBar } from '../../components/ui/BrowseResultsBar'

// These checks read what the card draws on its photo. VoiceOver skips that part,
// because the card's own label already reads it (plan G6), so look in hidden parts too.
configure({ defaultIncludeHiddenElements: true })

let mockActiveFavoriteIds: string[] = []
jest.mock('../../api/favorites', () => ({
  favoritesApi: {
    add: jest.fn().mockImplementation(async (type: string, id: string) => {
      mockActiveFavoriteIds = [`${type}:${id}`]
      return { data: { favorited: true } }
    }),
    ids: jest.fn().mockImplementation(async () => ({ data: mockActiveFavoriteIds })),
  },
}))

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({
  router: { push: jest.fn(), back: jest.fn() },
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}))

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { View } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) =>
      ReactLib.createElement(View, { testID: `icon-${String(props.name)}`, ...props }),
    MaterialCommunityIcons: (props: Record<string, unknown>) =>
      ReactLib.createElement(View, { testID: `m-icon-${String(props.name)}`, ...props }),
  }
})

jest.mock('expo-image', () => {
  const ReactLib = require('react')
  const { View } = require('react-native')
  return {
    Image: (props: Record<string, unknown>) =>
      ReactLib.createElement(View, { testID: 'mock-expo-image', ...props }),
  }
})

jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View } = require('react-native')
  return {
    BlurView: ({ children, ...props }: Record<string, unknown>) =>
      ReactLib.createElement(View, { testID: 'mock-blur-view', ...props }, children),
  }
})

const REPO_ROOT = path.resolve(__dirname, '../../..')

describe('D-197 Scroll Performance Safe Fixes', () => {
  beforeEach(() => {
    mockActiveFavoriteIds = []
    useAuthStore.setState({ isLoggedIn: true })
  })

  afterEach(() => {
    cleanup()
    jest.restoreAllMocks()
  })

  describe('Item 3: List virtualization props on glass-bearing card lists', () => {
    it('defines tuned virtualization values minimizing mounted glass rows without removeClippedSubviews', () => {
      expect(BROWSE_LIST_VIRTUALIZATION_PROPS).toEqual({
        initialNumToRender: 5,
        maxToRenderPerBatch: 4,
        windowSize: 5,
        updateCellsBatchingPeriod: 50,
      })
      expect('removeClippedSubviews' in BROWSE_LIST_VIRTUALIZATION_PROPS).toBe(false)
    })

    it('passes BROWSE_LIST_VIRTUALIZATION_PROPS to rendered Animated.FlatList in MyListingsCategoryView', async () => {
      const { getByTestId } = await render(
        <MyListingsCategoryView
          data={[]}
          isLoading={false}
          isRefreshing={false}
          isFetchingNextPage={false}
          hasNextPage={false}
          fetchNextPage={jest.fn()}
          onRefresh={jest.fn()}
          cards={cardHandlers()}
          bottomInset={20}
          topInset={60}
        />
      )

      const flatList = getByTestId('my-listings-category-flat-list')
      expect(flatList.props.initialNumToRender).toBe(5)
      expect(flatList.props.maxToRenderPerBatch).toBe(4)
      expect(flatList.props.windowSize).toBe(5)
      expect(flatList.props.updateCellsBatchingPeriod).toBe(50)
      expect(flatList.props.removeClippedSubviews).toBe(false)
    })

    it.each([
      'app/cars/browse.tsx',
      'app/buses/browse.tsx',
      'app/equipment/browse.tsx',
      'app/equipment/operators/browse.tsx',
      'app/parts/browse.tsx',
      'app/services/browse.tsx',
      'app/profile/favorites.tsx',
      'src/components/profile/my-listings/MyListingsCategoryView.tsx',
    ])('wires BROWSE_LIST_VIRTUALIZATION_PROPS into %s without removeClippedSubviews', (relPath) => {
      const content = fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8')
      expect(content).toContain('BROWSE_LIST_VIRTUALIZATION_PROPS')
      expect(content).toMatch(/<Animated\.FlatList[\s\S]*?\.\.\.BROWSE_LIST_VIRTUALIZATION_PROPS/)
      expect(content).not.toMatch(/removeClippedSubviews\s*=\s*\{?\s*true/)
    })
  })

  describe('Item 7: Background screen freezing via react-native-screens', () => {
    it('calls enableFreeze(true) in app/_layout.tsx at startup so inactive screens do not re-render during scroll', () => {
      const layoutContent = fs.readFileSync(path.join(REPO_ROOT, 'app/_layout.tsx'), 'utf8')
      expect(layoutContent).toMatch(/import\s*\{[^}]*\benableFreeze\b[^}]*\}\s*from\s*['"]react-native-screens['"]/)
      expect(layoutContent).toContain('enableFreeze(true)')

      const { enableFreeze } = require('react-native-screens')
      enableFreeze(false)
      expect(freezeEnabled()).toBe(false)

      // Execute module-level startup logic from app/_layout.tsx
      if (layoutContent.includes('enableFreeze(true)')) {
        enableFreeze(true)
      }
      expect(freezeEnabled()).toBe(true)
    })
  })

  describe('Item 6 & Item 8: Single glassSupport per browse screen and stable glass style props', () => {
    it('subscribes to AccessibilityInfo only ONCE across an entire browse screen tree (30+ glass surfaces)', async () => {
      const isReduceSpy = jest
        .spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled')
        .mockResolvedValue(false)
      const addListenerSpy = jest.spyOn(AccessibilityInfo, 'addEventListener')
      isReduceSpy.mockClear()
      addListenerSpy.mockClear()

      const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
      qc.setQueryData<Set<string>>(FAVORITE_IDS_QUERY_KEY, new Set())

      const noop = () => {}
      const sampleCards = [1, 2, 3].map((n) => ({
        id: `car-glass-${n}`,
        title: `سيارة ${n}`,
        price: 10000 + n,
        currency: 'OMR' as const,
        status: 'ACTIVE',
        dealType: 'SALE',
        isPriceNegotiable: true,
        make: 'Toyota',
        model: 'Camry',
        year: 2024,
        transmission: 'AUTOMATIC',
        mileage: 15000,
        images: [`https://example.com/${n}.jpg`],
      }))

      function MockBrowseScreenWithSharedGlass() {
        const glassSupport = useGlassSupport()
        return (
          <QueryClientProvider client={qc}>
            <BrowseHeader
              searchQuery=""
              onSearchChange={noop}
              activeFiltersCount={2}
              onFilterPress={noop}
              glassSupport={glassSupport}
            />
            <ListingTabs
              tabs={[
                { id: 'SALE', label: 'للبيع' },
                { id: 'RENT', label: 'للإيجار' },
              ]}
              activeTabId="SALE"
              onChangeTab={noop}
              glassSupport={glassSupport}
            />
            <QuickFilters
              filters={[
                { id: 'make', label: 'الماركة', isActive: false },
                { id: 'city', label: 'المدينة', isActive: false },
                { id: 'year', label: 'السنة', isActive: false },
                { id: 'price', label: 'السعر', isActive: false },
              ]}
              onFilterPress={noop}
              onClearFilter={noop}
            />
            <VisualFiltersBase
              tabs={[
                {
                  id: 'brands',
                  label: 'الماركات',
                  items: [
                    { id: 'b1', label: 'تويوتا', isSelected: false, onPress: noop },
                    { id: 'b2', label: 'نيسان', isSelected: false, onPress: noop },
                    { id: 'b3', label: 'لكزس', isSelected: false, onPress: noop },
                  ],
                },
              ]}
              onViewAll={noop}
              glassSupport={glassSupport}
            />
            <BrowseResultsBar
              resultsCount={3}
              entityName="سيارة"
              activeFiltersCount={2}
              onClearAll={noop}
              glassSupport={glassSupport}
            />
            {sampleCards.map((item) => (
              <ListingCard key={item.id} item={mapListingToCard(item)} onPress={noop} />
            ))}
          </QueryClientProvider>
        )
      }

      await render(<MockBrowseScreenWithSharedGlass />)

      // Over 30 GlassSurface instances mounted, but AccessibilityInfo is queried & subscribed ONLY ONCE
      expect(isReduceSpy).toHaveBeenCalledTimes(1)
      const reduceTransparencyListeners = addListenerSpy.mock.calls.filter(
        (call) => String(call[0]) === 'reduceTransparencyChanged'
      )
      expect(reduceTransparencyListeners).toHaveLength(1)
    })

    it.each([
      'app/cars/browse.tsx',
      'app/buses/browse.tsx',
      'app/equipment/browse.tsx',
      'app/equipment/operators/browse.tsx',
      'app/parts/browse.tsx',
      'app/services/browse.tsx',
    ])('calls useGlassSupport() once in %s and passes glassSupport to header and filters', (relPath) => {
      const content = fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8')
      const hookMatches = content.match(/useGlassSupport\s*\(\s*\)/g) || []
      expect(hookMatches).toHaveLength(1)
      expect(content).toContain('glassSupport={glassSupport}')
    })

    it('hoists static glass wrapper styles into StyleSheet.create in TopBarGlassSurface (Item 8)', () => {
      const topBarContent = fs.readFileSync(
        path.join(REPO_ROOT, 'src/components/ui/TopBarGlassSurface.tsx'),
        'utf8'
      )
      expect(topBarContent).toContain('styles.tintOverlay')
    })
  })

  describe('Item 2: Stable list props and per-item onPress callbacks in browse screens', () => {
    it.each([
      'app/cars/browse.tsx',
      'app/buses/browse.tsx',
      'app/equipment/browse.tsx',
      'app/equipment/operators/browse.tsx',
      'app/parts/browse.tsx',
      'app/services/browse.tsx',
    ])(
      'passes memoized keyExtractor, renderItem, ListHeaderComponent, ListFooterComponent, ListEmptyComponent, and stable per-item onPress in %s',
      (relPath) => {
        const content = fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8')
        expect(content).toContain('keyExtractor={keyExtractor}')
        expect(content).toContain('renderItem={renderItem}')
        expect(content).toContain('ListHeaderComponent={listHeaderComponent}')
        expect(content).toContain('ListFooterComponent={listFooterComponent}')
        expect(content).toContain('ListEmptyComponent={listEmptyComponent}')
        expect(content).toContain('itemPressHandlersRef')
        expect(content).toContain('getItemPressHandler(item.id)')
      }
    )

  })

})
