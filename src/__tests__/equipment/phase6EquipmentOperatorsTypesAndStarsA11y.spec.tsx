import React from 'react'
import { render, fireEvent, waitFor, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ReviewsScreen from '../../../app/reviews/[entityId]'
import { RatingStars } from '../../components/ui/RatingStars'
import { reviewsApi } from '../../api/reviews'

// Mocks
jest.mock('@shopify/flash-list', () => jest.requireActual('../../features/browse/__tests__/browseList').flashListOfViews())

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ entityId: 'eq-test-456', type: 'equipment' }),
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
  router: { back: jest.fn(), push: jest.fn() },
}))

jest.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'viewer-1' } }),
}))

jest.mock('../../api/reviews', () => ({
  reviewsApi: {
    getByEntity: jest.fn(),
    create: jest.fn(),
  },
}))

jest.mock('../../store/dialogStore', () => ({
  dialogService: {
    alert: jest.fn(),
    confirm: jest.fn(),
  },
}))

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
}

async function renderWithClient(ui: React.ReactElement, client = createTestQueryClient()) {
  return await render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe('Phase 6 Star Rating Accessibility (P6-3 / D-290)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('RatingStars and Reviews Accessibility', () => {
    it('renders RatingStars container with text accessibility role and label', async () => {
      const { root } = await render(<RatingStars rating={4} />)
      expect(root).toBeTruthy()
      expect(root?.props.accessible).toBe(true)
      expect(root?.props.accessibilityRole).toBe('text')
      expect(root?.props.accessibilityLabel).toBe('التقييم 4 من 5 نجوم')
    })

    it('renders interactive review stars with button role and state accessibility in ReviewsScreen write box', async () => {
      ;(reviewsApi.getByEntity as jest.Mock).mockResolvedValueOnce({
        data: { items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 } },
      })

      const queryClient = createTestQueryClient()

      const { getByTestId } = await renderWithClient(
        <ReviewsScreen />,
        queryClient
      )

      await waitFor(() => {
        expect(getByTestId('open-write-review-btn')).toBeTruthy()
      })

      await act(async () => {
        fireEvent.press(getByTestId('open-write-review-btn'))
      })

      // Wait for writeBox to open and star buttons to appear
      await waitFor(() => {
        expect(getByTestId('review-star-btn-1')).toBeTruthy()
      })

      // Verify star rating buttons accessibility via testID directly on TouchableOpacity
      for (let star = 1; star <= 5; star++) {
        const starBtn = getByTestId(`review-star-btn-${star}`)
        expect(starBtn).toBeTruthy()
        expect(starBtn.props.accessibilityRole).toBe('button')
        expect(starBtn.props.accessibilityLabel).toBe(`تقييم ${star} من 5 نجوم`)
        expect(starBtn.props.accessibilityState).toEqual({ selected: false })
        // Must be directly on the interactive pressable button, never a hidden View
        expect(starBtn.props.style?.display).not.toBe('none')
      }

      // Press star 4
      await act(async () => {
        fireEvent.press(getByTestId('review-star-btn-4'))
      })

      // Verify selected state updated
      const star4Btn = getByTestId('review-star-btn-4')
      expect(star4Btn.props.accessibilityState).toEqual({ selected: true })

      const star1Btn = getByTestId('review-star-btn-1')
      expect(star1Btn.props.accessibilityState).toEqual({ selected: true })

      const star5Btn = getByTestId('review-star-btn-5')
      expect(star5Btn.props.accessibilityState).toEqual({ selected: false })
    })
  })
})
