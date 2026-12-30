import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { ReviewsPage } from '../../features/reviews/pages/ReviewsPage'
import { reviewsApi } from '../../api/reviews'
import { reachEnd } from '../../features/browse/__tests__/browseList'

jest.mock('@shopify/flash-list', () => jest.requireActual('../../features/browse/__tests__/browseList').flashListOfViews())
jest.mock('expo-router', () => {
  const router = { push: jest.fn(), back: jest.fn() }
  return { router, useRouter: () => router }
})
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('../../api/reviews', () => ({ reviewsApi: { getByEntity: jest.fn(), create: jest.fn() } }))
jest.mock('../../components/moderation', () => ({ ReportSheet: () => null }))
let mockUser: { id: string } | null = { id: 'me' }
jest.mock('../../store/authStore', () => ({ useAuthStore: () => ({ user: mockUser }) }))

const review = (id: string, more: Record<string, unknown> = {}) => ({
  id,
  rating: 5,
  comment: `تعليق ${id}`,
  reviewer: { id: 'u-2', displayName: 'أحمد' },
  ...more,
})

function answer(items: unknown[], page: number, totalPages: number) {
  return {
    data: {
      items,
      meta: { total: 40, page, limit: 20, totalPages },
      summary: { averageRating: 4.8, reviewCount: 40 },
    },
  } as never
}

function open(options: Partial<React.ComponentProps<typeof ReviewsPage>> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <ReviewsPage entityId="seller-1" type="USER" startWriting={false} {...options} />
    </QueryClientProvider>,
  )
}

describe('reviews page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUser = { id: 'me' }
  })

  it('shows the server’s average of all reviews, not of the ones read, and reads the next page at the end', async () => {
    jest.mocked(reviewsApi.getByEntity).mockResolvedValueOnce(answer([review('r1')], 1, 2)).mockResolvedValueOnce(answer([review('r2')], 2, 2))
    await open()
    await waitFor(() => expect(screen.getByText('تعليق r1')).toBeTruthy())
    expect(screen.getByText('4.8')).toBeTruthy()
    expect(screen.getByText('40 تقييم')).toBeTruthy()

    await reachEnd()

    await waitFor(() => expect(screen.getByText('تعليق r2')).toBeTruthy())
    expect(reviewsApi.getByEntity).toHaveBeenLastCalledWith('seller-1', 'USER', 2)
  })

  it('has no write button on the reader’s own reviews', async () => {
    jest.mocked(reviewsApi.getByEntity).mockResolvedValue(answer([], 1, 1))
    await open({ entityId: 'me', startWriting: true })
    await waitFor(() => expect(screen.getByText('ستظهر هنا تقييمات المتعاملين معك.')).toBeTruthy())
    expect(screen.getByText('تقييماتي')).toBeTruthy()
    expect(screen.queryByTestId('open-write-review-btn')).toBeNull()
    expect(screen.queryByTestId('submit-review-btn')).toBeNull()
  })

  it('knows an operator’s own reviews by whom they are about', async () => {
    jest.mocked(reviewsApi.getByEntity).mockResolvedValue(answer([review('r1', { revieweeId: 'me' })], 1, 1))
    await open({ entityId: 'op-1', type: 'OPERATOR_LISTING' })
    await waitFor(() => expect(screen.getByText('تعليق r1')).toBeTruthy())
    expect(screen.queryByTestId('open-write-review-btn')).toBeNull()
  })

  it('opens the sheet with the condition of the kind, and shuts it', async () => {
    jest.mocked(reviewsApi.getByEntity).mockResolvedValue(answer([], 1, 1))
    await open({ entityId: 'op-1', type: 'OPERATOR_LISTING', startWriting: true })
    expect(screen.getByTestId('review-condition').props.children).toBe('التقييم متاح بعد التواصل مع المشغّل عبر الرسائل.')

    await fireEvent.press(screen.getByTestId('review-write-close'))
    expect(screen.queryByTestId('review-condition')).toBeNull()
  })

  it('does not open the sheet for a guest', async () => {
    mockUser = null
    jest.mocked(reviewsApi.getByEntity).mockResolvedValue(answer([], 1, 1))
    await open({ startWriting: true })
    await waitFor(() => expect(screen.getByTestId('reviews-empty-state')).toBeTruthy())
    expect(screen.queryByTestId('submit-review-btn')).toBeNull()
  })
})
