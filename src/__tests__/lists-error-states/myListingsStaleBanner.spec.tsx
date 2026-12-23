import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { makeAuthUser, makeUnifiedCardItem } from '../helpers/typedFixtures'
import { MyListingsAllView } from '../../components/profile/my-listings/MyListingsAllView'
import { MyListingsCategoryView } from '../../components/profile/my-listings/MyListingsCategoryView'
import { cardHandlers } from '../helpers/myListings'
import { useAuthStore } from '../../store/authStore'
import { MY_LISTINGS_SECTIONS_CONFIG } from '../../constants/myListingsSections'
import type { GroupedSectionData } from '../../constants/myListingsSections'
import type { MyListingItem, MyListingEntityType } from '../../types/my-listings.types'

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ push: jest.fn() }),
}))

function makeItem(params: {
  id: string
  entityType: MyListingEntityType
  rawStatus: string
  version?: number
  raw?: Record<string, unknown>
}): MyListingItem {
  const rawObj = params.raw ?? {
    id: params.id,
    title: 'تويوتا كامري 2024',
    dealType: 'SALE',
    status: params.rawStatus,
    price: 5000,
    images: [],
  }

  return {
    id: params.id,
    entityType: params.entityType,
    normalizedStatus: 'active',
    rawStatus: params.rawStatus,
    title: 'تويوتا كامري 2024',
    updatedAt: '2026-10-26T00:00:00.000Z',
    raw: rawObj,
    mapped: makeUnifiedCardItem({
      id: params.id,
      title: 'تويوتا كامري 2024',
      price: 5000,
      currency: 'OMR',
      images: [],
      governorate: 'مسقط',
      createdAt: '2026-10-26',
      category: 'cars',
      raw: rawObj,
    }),
    version: params.version ?? 1,
  }
}

describe('MyListings — Stale Data Banner (D-280)', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    jest.clearAllMocks()
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    })
    useAuthStore.setState({
      user: makeAuthUser({
        id: 'u-1',
        username: 'owner',
        phone: '+96891234567',
      }),
      isLoggedIn: true,
    })
  })

  describe('MyListingsAllView — StaleDataBanner', () => {
    const mockItem = makeItem({ id: 'item-1', entityType: 'car', rawStatus: 'ACTIVE' })
    const sections: GroupedSectionData[] = [
      {
        config: MY_LISTINGS_SECTIONS_CONFIG[0],
        items: [mockItem],
      },
    ]

    it('renders StaleDataBanner below header when isError=true and items exist', async () => {
      const onRefresh = jest.fn()

      await render(
        <QueryClientProvider client={queryClient}>
          <MyListingsAllView
            groupedSections={sections}
            isLoading={false}
            isError={true}
            isRefreshing={false}
            onRefresh={onRefresh}
            onSelectCategory={jest.fn()}
            cards={cardHandlers()}
            bottomInset={0}
            topInset={0}
            header={<></>}
          />
        </QueryClientProvider>
      )

      expect(screen.getByTestId('stale-data-banner')).toBeTruthy()
      expect(screen.getByText('تعذر تحديث البيانات، قد تكون المعلومات المعروضة قديمة')).toBeTruthy()

      const retryBtn = screen.getByTestId('stale-data-retry-button')
      fireEvent.press(retryBtn)
      expect(onRefresh).toHaveBeenCalledTimes(1)
    })

    it('does NOT render StaleDataBanner when isError=false', async () => {
      await render(
        <QueryClientProvider client={queryClient}>
          <MyListingsAllView
            groupedSections={sections}
            isLoading={false}
            isError={false}
            isRefreshing={false}
            onRefresh={jest.fn()}
            onSelectCategory={jest.fn()}
            cards={cardHandlers()}
            bottomInset={0}
            topInset={0}
            header={<></>}
          />
        </QueryClientProvider>
      )

      expect(screen.queryByTestId('stale-data-banner')).toBeNull()
    })
  })

  describe('MyListingsCategoryView — StaleDataBanner', () => {
    const mockItem = makeItem({ id: 'cat-item-1', entityType: 'car', rawStatus: 'ACTIVE' })

    it('renders StaleDataBanner in header when isError=true and data.length > 0', async () => {
      const onRefresh = jest.fn()

      await render(
        <QueryClientProvider client={queryClient}>
          <MyListingsCategoryView
            data={[mockItem]}
            isLoading={false}
            isError={true}
            isRefreshing={false}
            hasNextPage={false}
            isFetchingNextPage={false}
            fetchNextPage={jest.fn()}
            onRefresh={onRefresh}
            cards={cardHandlers()}
            bottomInset={0}
            topInset={0}
            header={<></>}
          />
        </QueryClientProvider>
      )

      expect(screen.getByTestId('stale-data-banner')).toBeTruthy()
      expect(screen.getByText('تعذر تحديث البيانات، قد تكون المعلومات المعروضة قديمة')).toBeTruthy()
    })

    it('does NOT render StaleDataBanner when data is empty and isError=true (shows EmptyState error)', async () => {
      await render(
        <QueryClientProvider client={queryClient}>
          <MyListingsCategoryView
            data={[]}
            isLoading={false}
            isError={true}
            isRefreshing={false}
            hasNextPage={false}
            isFetchingNextPage={false}
            fetchNextPage={jest.fn()}
            onRefresh={jest.fn()}
            cards={cardHandlers()}
            bottomInset={0}
            topInset={0}
            header={<></>}
          />
        </QueryClientProvider>
      )

      expect(screen.queryByTestId('stale-data-banner')).toBeNull()
      expect(screen.getByTestId('my-listings-category-error-state')).toBeTruthy()
      expect(screen.getByText('تعذر تحميل الإعلانات')).toBeTruthy()
    })
  })
})
