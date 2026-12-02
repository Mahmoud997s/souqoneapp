import React from 'react'
import fs from 'fs'
import path from 'path'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReportListingRow } from '../../components/moderation/ReportListingRow'
import { ModerationHiddenBanner } from '../../components/moderation/ModerationHiddenBanner'
import { ChatBlockedBanner } from '../../components/chat/ChatBlockedBanner'
import { OwnerCardActions } from '../../components/profile/my-listings/OwnerCardActions'
import { normalizeAndMerge } from '../../utils/normalizeAndMerge'
import { BLOCK_CONFIRM_MESSAGE_AR } from '../../utils/moderationErrors'
import { moderationApi } from '../../api/moderation'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import { reviewsApi } from '../../api/reviews'
import ReviewsScreen from '../../../app/reviews/[entityId]'
import { router } from 'expo-router'

jest.setTimeout(20000)

const mockPush = jest.fn()
const mockBack = jest.fn()

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
  },
  useRouter: () => ({
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
  }),
  useLocalSearchParams: () => ({ entityId: 'seller-1', type: 'USER' }),
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { Text } = require('react-native')
  return {
    Ionicons: (props: { name: string }) => React.createElement(Text, null, props.name),
  }
})

jest.mock('../../api/moderation', () => ({
  moderationApi: {
    createReport: jest.fn(),
    blockUser: jest.fn(),
    unblockUser: jest.fn(),
    getBlockedUsers: jest.fn(),
  },
}))

jest.mock('../../api/reviews', () => ({
  reviewsApi: {
    getByEntity: jest.fn(),
    create: jest.fn(),
  },
}))

jest.mock('../../components/ui/AppHeader', () => ({
  AppHeader: () => null,
}))

jest.mock('../../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn(),
    showActionSheet: jest.fn(),
  },
}))

const mockedCreateReport = jest.mocked(moderationApi.createReport)
const mockedReviewsGet = jest.mocked(reviewsApi.getByEntity)
const mockedReviewsCreate = jest.mocked(reviewsApi.create)

describe('D-411 Moderation UI Placements, Hidden Badges, Chat Blocked Banner & Reviews', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({
      user: {
        id: 'viewer-1',
        email: 'viewer@example.com',
        username: 'viewer1',
        role: 'user',
        isVerified: true,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      isLoggedIn: true,
      isGuest: false,
    })
  })

  afterEach(async () => {
    await cleanup()
  })

  it('1. ReportListingRow hides for owner, login-gates guest, and submits exact targetModel for signed-in visitor', async () => {
    const ownerView = await render(
      <ReportListingRow
        listingId="car-1"
        targetModel="listing"
        redirectPath="/cars/car-1"
        isOwner={true}
      />
    )
    expect(ownerView.queryByTestId('listing-report-btn')).toBeNull()
    await cleanup()

    useAuthStore.setState({ user: null, isLoggedIn: false, isGuest: true })
    const guestView = await render(
      <ReportListingRow
        listingId="car-1"
        targetModel="listing"
        redirectPath="/cars/car-1"
        isOwner={false}
      />
    )
    await fireEvent.press(guestView.getByTestId('listing-report-btn'))
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining('/login'))
    await cleanup()

    useAuthStore.setState({
      user: {
        id: 'viewer-1',
        email: 'viewer@example.com',
        username: 'viewer1',
        role: 'user',
        isVerified: true,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      isLoggedIn: true,
      isGuest: false,
    })
    mockedCreateReport.mockResolvedValueOnce({
      data: { id: 'r-1', status: 'OPEN', alreadyReported: false },
    } as never)

    const visitorView = await render(
      <ReportListingRow
        listingId="part-9"
        targetModel="sparePart"
        redirectPath="/parts/part-9"
        isOwner={false}
      />
    )
    await fireEvent.press(visitorView.getByTestId('listing-report-btn'))
    await fireEvent.press(visitorView.getByTestId('report-reason-SCAM'))
    await fireEvent.press(visitorView.getByTestId('report-submit-btn'))

    await waitFor(() => {
      expect(mockedCreateReport).toHaveBeenCalledWith({
        targetType: 'LISTING',
        targetId: 'part-9',
        targetModel: 'sparePart',
        reason: 'SCAM',
        details: undefined,
      })
    })
  })

  it('2. Every one of the 6 live detail screens wires the exact backend ReportableListingModel', () => {
    const repoRoot = path.resolve(__dirname, '..', '..', '..')
    const expectedModels: Array<[string, string]> = [
      ['src/screens/cars/CarDetailScreen.tsx', 'targetModel="listing"'],
      ['src/screens/buses/BusDetailScreen.tsx', 'targetModel="busListing"'],
      ['src/screens/equipment/EquipmentDetailScreen.tsx', 'targetModel="equipmentListing"'],
      ['src/screens/operators/OperatorDetailScreen.tsx', 'targetModel="operatorListing"'],
      ['src/screens/parts/PartDetailScreen.tsx', 'targetModel="sparePart"'],
      ['src/screens/services/ServiceDetailScreen.tsx', 'targetModel="carService"'],
    ]

    for (const [relPath, expectedAttr] of expectedModels) {
      const content = fs.readFileSync(path.join(repoRoot, relPath), 'utf8')
      expect(content).toContain('<ReportListingRow')
      expect(content).toContain(expectedAttr)
      expect(content).toContain('<ModerationHiddenBanner')
    }
  })

  it('3. ModerationHiddenBanner renders owner-only hidden label and reason, and normalizeAndMerge preserves moderation fields', async () => {
    const hiddenView = await render(
      <ModerationHiddenBanner
        hiddenByModeration={true}
        moderationReason="صور مخالفة للسياسة"
        variant="banner"
      />
    )
    expect(hiddenView.getByTestId('moderation-hidden-banner')).toBeTruthy()
    expect(hiddenView.getByText('مخفي بواسطة الإدارة')).toBeTruthy()
    expect(hiddenView.getByText('السبب: صور مخالفة للسياسة')).toBeTruthy()
    await cleanup()

    const visibleView = await render(
      <ModerationHiddenBanner hiddenByModeration={false} moderationReason="ignored" variant="banner" />
    )
    expect(visibleView.queryByTestId('moderation-hidden-banner')).toBeNull()
    await cleanup()

    const ownerCardView = await render(
      <OwnerCardActions
        isEditSupported={true}
        hiddenByModeration={true}
        moderationReason="محتوى مضلل"
        onEdit={jest.fn()}
        onDelete={jest.fn()}
      />
    )
    expect(ownerCardView.getByTestId('moderation-hidden-badge')).toBeTruthy()
    expect(ownerCardView.getByText('مخفي بواسطة الإدارة')).toBeTruthy()
    expect(ownerCardView.getByText('السبب: محتوى مضلل')).toBeTruthy()

    const merged = normalizeAndMerge({
      cars: [
        {
          id: 'car-h1',
          title: 'كامري',
          status: 'ACTIVE',
          hiddenByModeration: true,
          moderationReason: 'مخالفة',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    })
    expect(merged[0].hiddenByModeration).toBe(true)
    expect(merged[0].moderationReason).toBe('مخالفة')
  })

  it('4. ChatBlockedBanner shows unblock button ONLY when blockedByMe is true, and never leaks who blocked whom when false', async () => {
    const onUnblock = jest.fn()
    const byMeView = await render(
      <ChatBlockedBanner blockedByMe={true} insetsBottom={0} onUnblock={onUnblock} />
    )
    expect(byMeView.getByText('قمت بحظر هذا المستخدم')).toBeTruthy()
    await fireEvent.press(byMeView.getByTestId('chat-unblock-btn'))
    expect(onUnblock).toHaveBeenCalledTimes(1)
    await cleanup()

    const unavailableView = await render(
      <ChatBlockedBanner blockedByMe={false} insetsBottom={0} />
    )
    expect(unavailableView.getByText('لا يمكنك مراسلة هذا المستخدم')).toBeTruthy()
    expect(unavailableView.queryByTestId('chat-unblock-btn')).toBeNull()
  })

  it('5. ReviewsScreen hides report on own review, shows report on other reviews, and maps 403 USER_BLOCKED cleanly', async () => {
    mockedReviewsGet.mockResolvedValueOnce({
      data: {
        items: [
          {
            id: 'rev-own',
            rating: 5,
            comment: 'تقييمي أنا',
            createdAt: new Date().toISOString(),
            reviewer: { id: 'viewer-1', displayName: 'أنا' },
          },
          {
            id: 'rev-other',
            rating: 2,
            comment: 'تعليق مسيء',
            createdAt: new Date().toISOString(),
            reviewer: { id: 'other-2', displayName: 'مستخدم آخر' },
          },
        ],
      },
    } as never)
    mockedReviewsCreate.mockRejectedValueOnce({
      response: { status: 403, data: { code: 'USER_BLOCKED', message: 'raw server blocked msg' } },
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const view = await render(
      <QueryClientProvider client={qc}>
        <ReviewsScreen />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(view.getByText('تعليق مسيء')).toBeTruthy()
    })

    expect(view.queryByTestId('review-report-btn-rev-own')).toBeNull()
    expect(view.getByTestId('review-report-btn-rev-other')).toBeTruthy()

    await fireEvent.press(view.getByTestId('open-write-review-btn'))
    await fireEvent.press(view.getByTestId('review-star-btn-4'))
    await fireEvent.press(view.getByTestId('submit-review-btn'))

    await waitFor(() => {
      expect(view.getByTestId('review-submit-error')).toBeTruthy()
    })
    expect(view.getByText(/بسبب حظر بين الحسابين/)).toBeTruthy()
    expect(view.queryByText('raw server blocked msg')).toBeNull()
    expect(mockPush).not.toHaveBeenCalled()
    expect(toastService.show).toHaveBeenCalledWith({
      kind: 'error',
      title: expect.stringContaining('حظر'),
    })
  })

  it('6. ReportListingRow uses plain useRouter() and real useAuthStore((s) => s.isLoggedIn) without test-mock fallbacks, and block wording is honest', () => {
    const repoRoot = path.resolve(__dirname, '..', '..', '..')
    const rowSrc = fs.readFileSync(
      path.join(repoRoot, 'src', 'components', 'moderation', 'ReportListingRow.tsx'),
      'utf8'
    )
    expect(rowSrc).toContain('useAuthStore((s) => s.isLoggedIn)')
    expect(rowSrc).toContain('const router = useRouter()')
    expect(rowSrc).not.toContain('typeof useRouter')
    expect(rowSrc).not.toContain('try {')
    expect(rowSrc).not.toContain('s?.')

    expect(BLOCK_CONFIRM_MESSAGE_AR).toContain('مراسلتك')
    expect(BLOCK_CONFIRM_MESSAGE_AR).toContain('تقييمك')
    expect(BLOCK_CONFIRM_MESSAGE_AR).toContain('القوائم')
    expect(BLOCK_CONFIRM_MESSAGE_AR).toContain('محادثاتك')
    expect(BLOCK_CONFIRM_MESSAGE_AR).not.toContain('رؤية إعلاناته')
  })
})
