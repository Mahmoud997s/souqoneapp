import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import { PublicProfileSectionList } from '../../components/profile/public-profile/PublicProfileSectionList'
import { mapListingToCard } from '../../utils/mappers'

jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useRouter: () => ({ push: jest.fn() }) }))
jest.mock('../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(async () => ({ data: [] })) } }))

const item = mapListingToCard({ id: 'car-1', title: 'تويوتا كامري', user: { id: 'seller-1', displayName: 'متجر النور' } })
const HIDDEN = { includeHiddenElements: true }

function renderList(overrides: Partial<React.ComponentProps<typeof PublicProfileSectionList>> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <PublicProfileSectionList
        vertical="car"
        items={[]}
        isLoading={false}
        isError={false}
        isRefreshing={false}
        isFetchingNextPage={false}
        hasNextPage={false}
        onRefresh={jest.fn()}
        onRetry={jest.fn()}
        onLoadMore={jest.fn()}
        {...overrides}
      />
    </QueryClientProvider>,
  )
}

describe('PublicProfileSectionList states', () => {
  it('shows an empty state for a zero-count tab', async () => {
    await renderList({ vertical: 'bus' })
    expect(screen.getByText('لا توجد حافلات حالياً')).toBeTruthy()
  })

  it('shows retry for a query error', async () => {
    const onRetry = jest.fn()
    await renderList({ isError: true, onRetry })
    fireEvent.press(screen.getByRole('button', { name: 'إعادة تحميل الإعلانات' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('shows load more and forwards the action when another page exists', async () => {
    const onLoadMore = jest.fn()
    await renderList({ items: [item], hasNextPage: true, onLoadMore })
    expect(screen.getByText('تويوتا كامري', HIDDEN)).toBeTruthy()
    fireEvent.press(screen.getByRole('button', { name: 'تحميل المزيد من الإعلانات' }))
    expect(onLoadMore).toHaveBeenCalledTimes(1)
  })

  it('keeps loaded listings visible and offers retry after a later-page error', async () => {
    const onRetry = jest.fn()
    await renderList({ items: [item], isError: true, hasNextPage: true, onRetry })
    expect(screen.getByText('تويوتا كامري', HIDDEN)).toBeTruthy()
    expect(screen.queryByText('تعذر تحميل الإعلانات')).toBeNull()
    fireEvent.press(screen.getByRole('button', { name: 'إعادة تحميل الإعلانات' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('shows the ads without the seller, who is at the top of the page, and opens the pressed one', async () => {
    await renderList({ items: [item] })
    expect(screen.queryByText('متجر النور', HIDDEN)).toBeNull()

    await fireEvent.press(screen.getByTestId('listing-card-open'))
    expect(router.push).toHaveBeenCalledWith({ pathname: '/cars/[id]', params: { id: 'car-1' } })
  })
})
