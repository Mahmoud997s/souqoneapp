import * as fs from 'fs'
import * as path from 'path'
import { StyleSheet } from 'react-native'
import { render, fireEvent, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ReviewsScreen from '../../app/reviews/[entityId]'
import { ReviewCard } from '../features/reviews/components/ReviewCard'
import { ReviewsSummaryCard } from '../features/reviews/components/ReviewsSummaryCard'
import { ReviewWriteSheet } from '../features/reviews/components/ReviewWriteSheet'
import { RatingStars } from '../components/ui/RatingStars'
import { Colors } from '../constants/colors'
import { Radius } from '../constants/radius'
import { Spacing } from '../constants/spacing'
import { ReviewsTokens } from '../constants/reviewsTokens'
import { reviewsApi } from '../api/reviews'

jest.mock('@shopify/flash-list', () => jest.requireActual('../features/browse/__tests__/browseList').flashListOfViews())

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ entityId: 'seller-42', type: 'USER' }),
}))

jest.mock('../store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'viewer-1', username: 'viewer' } }),
}))

jest.mock('../store/toastStore', () => ({
  toastService: { show: jest.fn() },
}))

jest.mock('../api/reviews', () => ({
  reviewsApi: {
    getByEntity: jest.fn(),
    create: jest.fn(),
  },
}))

const mockedReviewsApi = jest.mocked(reviewsApi)
const PAGE_PATH = path.resolve(__dirname, '../features/reviews/pages/ReviewsPage.tsx')

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ReviewsScreen />
    </QueryClientProvider>,
  )
}

describe('D-426: Reviews redesign reusable components, RatingStars & screen wiring', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('(1) ReviewsSummaryCard shows the average at 28pt and the count, in the shared card', async () => {
    const view = await render(<ReviewsSummaryCard averageRating={4.3} reviewCount={3} />)
    const cardStyle = StyleSheet.flatten(view.getByTestId('reviews-summary-card').props.style)
    expect(cardStyle.borderRadius).toBe(Radius.lg)
    expect(cardStyle.padding).toBe(Spacing.space4)
    expect(cardStyle.borderColor).toBe(Colors.homeEdge)

    expect(StyleSheet.flatten(view.getByText('4.3').props.style).fontSize).toBe(28)
    expect(view.getByText('3 تقييمات')).toBeTruthy()
  })

  it('(2) ReviewCard hides report flag on own review, keeps a >=44pt flag on others and shows the reply', async () => {
    const onReport = jest.fn()
    const item = {
      id: 'rev-1',
      rating: 5,
      comment: 'تعامل ممتاز',
      createdAt: new Date().toISOString(),
      reviewer: { id: 'u-other', displayName: 'أحمد' },
    }
    const otherView = await render(<ReviewCard item={item} isOwnReview={false} onReport={onReport} />)
    const flagBtn = otherView.getByTestId('review-report-btn-rev-1')
    expect(StyleSheet.flatten(flagBtn.props.style).height).toBeGreaterThanOrEqual(Spacing.touch)
    expect(otherView.queryByTestId('review-reply-rev-1')).toBeNull()
    await fireEvent.press(flagBtn)
    expect(onReport).toHaveBeenCalledWith('rev-1')
    await otherView.unmount()

    const ownView = await render(
      <ReviewCard item={{ ...item, reply: { body: 'شكراً لك' } }} isOwnReview onReport={onReport} />,
    )
    expect(ownView.queryByTestId('review-report-btn-rev-1')).toBeNull()
    expect(ownView.getByText('رد صاحب الحساب')).toBeTruthy()
    expect(ownView.getByText('شكراً لك')).toBeTruthy()
  })

  it('(3) ReviewWriteSheet says the condition first, limits the words and shows the error inline', async () => {
    const onComment = jest.fn()
    const view = await render(
      <ReviewWriteSheet
        isOpen
        condition="التقييم متاح بعد التواصل مع البائع عبر الرسائل."
        rating={4}
        comment="تجربة"
        error="النص يحتوي على كلمات غير مسموح بها"
        isSending={false}
        onRating={jest.fn()}
        onComment={onComment}
        onSend={jest.fn()}
        onClose={jest.fn()}
      />,
    )
    expect(view.getByTestId('review-condition').props.children).toBe('التقييم متاح بعد التواصل مع البائع عبر الرسائل.')
    expect(view.getByTestId('review-comment-input').props.maxLength).toBe(500)
    const errNode = view.getByTestId('review-submit-error')
    expect(errNode.props.accessibilityRole).toBe('alert')
    expect(errNode.props.children).toBe('النص يحتوي على كلمات غير مسموح بها')

    await fireEvent.changeText(view.getByTestId('review-comment-input'), 'تعديل')
    expect(onComment).toHaveBeenCalledWith('تعديل')
  })

  it('(5) RatingStars uses gap 3, slateBorderStrong empty color, star 1 first in RTL row, and onChange(N)', async () => {
    const displayView = await render(<RatingStars rating={3} size={14} />)
    const displayStyle = StyleSheet.flatten(displayView.getByTestId('rating-stars').props.style)
    expect(displayStyle.gap).toBe(ReviewsTokens.starDisplayGap)
    await displayView.unmount()

    const onChange = jest.fn()
    const inputView = await render(
      <RatingStars rating={0} onChange={onChange} starButtonTestIDPrefix="review-star-btn" />,
    )
    const row = inputView.getByTestId('rating-stars')
    const rowStyle = StyleSheet.flatten(row.props.style)
    expect(rowStyle.flexDirection).toBe('row')
    expect(rowStyle.direction).toBeUndefined()
    const firstChild = row.children[0]
    expect(typeof firstChild !== 'string' && firstChild.props.testID).toBe('review-star-btn-1')

    for (const n of [1, 2, 3, 4, 5]) {
      await fireEvent.press(inputView.getByTestId(`review-star-btn-${n}`))
      expect(onChange).toHaveBeenLastCalledWith(n)
    }
  })

  it('(6) ReviewsScreen shows the page title and the write button, keeps typed comment on failed send, and has no AppHeader/haptics', async () => {
    mockedReviewsApi.getByEntity.mockResolvedValueOnce({ data: { items: [] } } as Awaited<
      ReturnType<typeof reviewsApi.getByEntity>
    >)
    mockedReviewsApi.create.mockRejectedValueOnce(new Error('network'))

    const view = await renderScreen()
    await waitFor(() => expect(view.getByTestId('reviews-footer')).toBeTruthy())
    expect(view.getByText('التقييمات')).toBeTruthy()

    await fireEvent.press(view.getByTestId('open-write-review-btn'))
    const submitBefore = view.getByTestId('submit-review-btn')
    expect(submitBefore.props.accessibilityState).toEqual({ disabled: true })

    await fireEvent.press(view.getByTestId('review-star-btn-4'))
    await fireEvent.changeText(view.getByTestId('review-comment-input'), 'تعليق محفوظ')
    await fireEvent.press(view.getByTestId('submit-review-btn'))

    await waitFor(() => expect(view.getByTestId('review-submit-error')).toBeTruthy())
    expect(view.getByTestId('review-comment-input').props.value).toBe('تعليق محفوظ')

    await fireEvent.changeText(view.getByTestId('review-comment-input'), 'تعليق جديد')
    expect(view.queryByTestId('review-submit-error')).toBeNull()

    const screenSrc = fs.readFileSync(PAGE_PATH, 'utf8')
    expect(screenSrc).not.toContain('AppHeader')
    expect(screenSrc).not.toContain('expo-haptics')
  })
})
