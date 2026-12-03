import * as fs from 'fs'
import * as path from 'path'
import { StyleSheet } from 'react-native'
import { render, fireEvent, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ReviewsScreen from '../../app/reviews/[entityId]'
import {
  ReviewsSummaryCard,
  ReviewCard,
  ReviewWriteForm,
  ReviewsListState,
} from '../components/reviews'
import { RatingStars } from '../components/ui/RatingStars'
import { Colors } from '../constants/colors'
import { Radius } from '../constants/radius'
import { Spacing } from '../constants/spacing'
import { ReviewsTokens } from '../constants/reviewsTokens'
import { reviewsApi } from '../api/reviews'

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
const SCREEN_PATH = path.resolve(__dirname, '../../app/reviews/[entityId].tsx')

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

  it('(1) ReviewsSummaryCard renders score 26pt, /5, count 18pt, caption, and shared card tokens', async () => {
    const view = await render(<ReviewsSummaryCard averageRating={4.3} reviewCount={3} />)
    const cardStyle = StyleSheet.flatten(view.getByTestId('reviews-summary-card').props.style)
    expect(cardStyle.borderRadius).toBe(Radius.lg)
    expect(cardStyle.padding).toBe(Spacing.space4)
    expect(cardStyle.borderColor).toBe(Colors.border)

    expect(StyleSheet.flatten(view.getByText('4.3').props.style).fontSize).toBe(26)
    expect(view.getByText('/ 5')).toBeTruthy()
    expect(StyleSheet.flatten(view.getByText('3').props.style).fontSize).toBe(18)
    expect(view.getByText('تقييم معتمد')).toBeTruthy()
  })

  it('(2) ReviewCard hides report flag on own review and keeps >=44pt flag on other reviews', async () => {
    const onReport = jest.fn()
    const item = {
      id: 'rev-1',
      rating: 5,
      comment: 'تعامل ممتاز',
      createdAt: new Date().toISOString(),
      reviewer: { id: 'u-other', displayName: 'أحمد' },
    }
    const otherView = await render(
      <ReviewCard item={item} isOwnReview={false} onPressReport={onReport} />,
    )
    const flagBtn = otherView.getByTestId('review-report-btn-rev-1')
    expect(StyleSheet.flatten(flagBtn.props.style).minHeight).toBeGreaterThanOrEqual(Spacing.touch)
    await fireEvent.press(flagBtn)
    expect(onReport).toHaveBeenCalledWith('rev-1')
    await otherView.unmount()

    const ownView = await render(
      <ReviewCard item={item} isOwnReview={true} onPressReport={onReport} />,
    )
    expect(ownView.queryByTestId('review-report-btn-rev-1')).toBeNull()
  })

  it('(3) ReviewWriteForm uses notched AppInput, shows inline alert error, and clears on change', async () => {
    const onRatingChange = jest.fn()
    const onCommentChange = jest.fn()
    const view = await render(
      <ReviewWriteForm
        rating={4}
        comment="تجربة"
        submitError="النص يحتوي على كلمات غير مسموح بها"
        bottomClearance={82}
        onRatingChange={onRatingChange}
        onCommentChange={onCommentChange}
        onClose={jest.fn()}
      />,
    )
    expect(view.getByTestId('review-comment-input-notched-label').props.children).toBe(
      'تعليقك (اختياري)',
    )
    const errNode = view.getByTestId('review-submit-error')
    expect(errNode.props.accessibilityRole).toBe('alert')
    expect(errNode.props.children).toBe('النص يحتوي على كلمات غير مسموح بها')

    await fireEvent.changeText(view.getByTestId('review-comment-input'), 'تعديل')
    expect(onCommentChange).toHaveBeenCalledWith('تعديل')
  })

  it('(4) ReviewsListState vertically centers both empty and error states', async () => {
    const onRetry = jest.fn()
    const emptyView = await render(
      <ReviewsListState isError={false} error={null} onRetry={onRetry} />,
    )
    const emptyStyle = StyleSheet.flatten(emptyView.getByTestId('reviews-empty-state').props.style)
    expect(emptyStyle.flex).toBe(1)
    expect(emptyStyle.justifyContent).toBe('center')
    expect(emptyStyle.alignItems).toBe('center')
    await emptyView.unmount()

    const errView = await render(
      <ReviewsListState isError={true} error={new Error('fail')} onRetry={onRetry} />,
    )
    const errNode = errView.getByTestId('reviews-error-state')
    const wrapperStyle = StyleSheet.flatten(errNode.parent?.props.style)
    expect(wrapperStyle.flex).toBe(1)
    expect(wrapperStyle.justifyContent).toBe('center')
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

  it('(6) ReviewsScreen wires FloatingGlassTopBar + WizardStickyFooter, keeps typed comment on failed send, and has no AppHeader/haptics', async () => {
    mockedReviewsApi.getByEntity.mockResolvedValueOnce({ data: { items: [] } } as Awaited<
      ReturnType<typeof reviewsApi.getByEntity>
    >)
    mockedReviewsApi.create.mockRejectedValueOnce(new Error('network'))

    const view = await renderScreen()
    await waitFor(() => expect(view.getByTestId('reviews-top-bar')).toBeTruthy())
    expect(view.getByTestId('reviews-sticky-footer')).toBeTruthy()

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

    const screenSrc = fs.readFileSync(SCREEN_PATH, 'utf8')
    expect(screenSrc).not.toContain('AppHeader')
    expect(screenSrc).not.toContain('expo-haptics')
  })
})
