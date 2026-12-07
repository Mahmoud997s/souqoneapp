import React from 'react'
import { render, fireEvent, waitFor, cleanup, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AdminEntrySection } from '../../components/admin'
import AdminReportsScreen from '../../../app/admin/reports'
import AdminReportDetailScreen from '../../../app/admin/reports/[id]'
import AdminBannedTermsScreen from '../../../app/admin/banned-terms'
import { adminModerationApi } from '../../api/adminModeration'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import { ADMIN_ERROR_MESSAGES_AR } from '../../utils/adminModerationErrors'
import type { User } from '../../types/auth.types'
import type { AdminReportDetailResponse } from '../../types/adminModeration.types'

const mockPush = jest.fn()
const mockBack = jest.fn()
let mockReportIdParam = 'rep-100'

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
  },
  useRouter: () => ({
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
  }),
  useLocalSearchParams: () => ({ id: mockReportIdParam }),
}))

jest.mock('expo-image', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    Image: (props: Record<string, unknown>) => ReactMock.createElement(RNView, props),
  }
})

jest.mock('../../api/adminModeration', () => ({
  adminModerationApi: {
    getOpenCount: jest.fn(),
    listReports: jest.fn(),
    getReportDetail: jest.fn(),
    resolveReport: jest.fn(),
    hideListing: jest.fn(),
    restoreListing: jest.fn(),
    hideMessage: jest.fn(),
    hideReview: jest.fn(),
    restoreReview: jest.fn(),
    listBannedTerms: jest.fn(),
    createBannedTerm: jest.fn(),
    deleteBannedTerm: jest.fn(),
  },
}))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

function makeUser(role: User['role']): User {
  return {
    id: `u-${role}`,
    username: 'staffuser',
    email: 'staff@example.com',
    role,
    isVerified: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  }
}

function makeReportDetail(
  overrides?: Partial<AdminReportDetailResponse>
): AdminReportDetailResponse {
  return {
    report: {
      id: 'rep-100',
      source: 'USER',
      targetType: 'LISTING',
      targetId: 'car-99',
      targetModel: 'listing',
      targetOwnerId: 'owner-1',
      reason: 'SCAM',
      details: 'سعر غير منطقي',
      status: 'OPEN',
      resolvedById: null,
      resolvedAt: null,
      action: null,
      resolutionNote: null,
      createdAt: '2026-12-02T10:00:00.000Z',
    },
    targetPreview: {
      exists: true,
      title: 'تويوتا كامري 2022',
      firstImage: 'https://example.com/car.jpg',
      hiddenByModeration: false,
      owner: {
        id: 'owner-1',
        displayName: 'سالم العماني',
        username: 'salem_om',
        phone: '+968***67',
        email: 's***@domain.com',
      },
    },
    targetReports: [
      {
        reason: 'SCAM',
        details: 'سعر غير منطقي',
        createdAt: '2026-12-02T10:00:00.000Z',
      },
    ],
    ownerHistory: {
      ownerId: 'owner-1',
      previousReportCount: 2,
      previousAuditActions: [],
    },
    ...overrides,
  }
}

describe('D-413: Admin Entry, Guards, Reports List/Detail, Direct Hide/Restore, and Banned Terms', () => {
  const confirmSpy = jest.spyOn(toastService, 'confirm')
  const toastShowSpy = jest.spyOn(toastService, 'show')

  beforeEach(() => {
    jest.clearAllMocks()
    mockReportIdParam = 'rep-100'
    useAuthStore.setState({
      user: makeUser('USER'),
      isLoggedIn: true,
      isGuest: false,
      isLoading: false,
    })
  })

  afterEach(async () => {
    await cleanup()
  })

  describe('Req 2: Entry point & route guards (USER vs MODERATOR vs ADMIN)', () => {
    it('hides AdminEntrySection and sends zero requests for USER and lowercase admin', async () => {
      const Wrapper = createWrapper()
      const screenUser = await render(
        <Wrapper>
          <AdminEntrySection userRole="USER" />
        </Wrapper>
      )
      expect(screenUser.queryByTestId('admin-entry-section')).toBeNull()
      expect(adminModerationApi.getOpenCount).not.toHaveBeenCalled()

      await cleanup()

      const screenLower = await render(
        <Wrapper>
          <AdminEntrySection userRole="admin" />
        </Wrapper>
      )
      expect(screenLower.queryByTestId('admin-entry-section')).toBeNull()
      expect(adminModerationApi.getOpenCount).not.toHaveBeenCalled()
    })

    it('shows Reports row with openCount badge for MODERATOR and hides Banned Terms row', async () => {
      ;(adminModerationApi.getOpenCount as jest.Mock).mockResolvedValueOnce({
        data: { openCount: 5 },
      })
      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <AdminEntrySection userRole="MODERATOR" />
        </Wrapper>
      )

      expect(screen.getByTestId('admin-entry-reports-row')).toBeTruthy()
      expect(screen.queryByTestId('admin-entry-banned-terms-row')).toBeNull()
      await waitFor(() => {
        expect(screen.getByTestId('admin-entry-open-count-badge')).toBeTruthy()
      })
      expect(screen.getByText('5')).toBeTruthy()
    })

    it('shows BOTH Reports row and Banned Terms row for ADMIN', async () => {
      ;(adminModerationApi.getOpenCount as jest.Mock).mockResolvedValueOnce({
        data: { openCount: 3 },
      })
      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <AdminEntrySection userRole="ADMIN" />
        </Wrapper>
      )

      expect(screen.getByTestId('admin-entry-reports-row')).toBeTruthy()
      expect(screen.getByTestId('admin-entry-banned-terms-row')).toBeTruthy()
    })

    it('blocks USER on all admin screens with "غير مصرح" and sends ZERO API requests', async () => {
      useAuthStore.setState({ user: makeUser('USER') })
      const Wrapper = createWrapper()

      const s1 = await render(
        <Wrapper>
          <AdminReportsScreen />
        </Wrapper>
      )
      expect(s1.getByTestId('admin-unauthorized-view')).toBeTruthy()
      expect(s1.getByText('غير مصرح')).toBeTruthy()
      expect(adminModerationApi.listReports).not.toHaveBeenCalled()
      await cleanup()

      const s2 = await render(
        <Wrapper>
          <AdminReportDetailScreen />
        </Wrapper>
      )
      expect(s2.getByTestId('admin-unauthorized-view')).toBeTruthy()
      expect(adminModerationApi.getReportDetail).not.toHaveBeenCalled()
      await cleanup()

      const s3 = await render(
        <Wrapper>
          <AdminBannedTermsScreen />
        </Wrapper>
      )
      expect(s3.getByTestId('admin-unauthorized-view')).toBeTruthy()
      expect(adminModerationApi.listBannedTerms).not.toHaveBeenCalled()
    })

    it('blocks MODERATOR on Banned Terms screen (ADMIN only) with "غير مصرح" and sends ZERO requests', async () => {
      useAuthStore.setState({ user: makeUser('MODERATOR') })
      const Wrapper = createWrapper()

      const screen = await render(
        <Wrapper>
          <AdminBannedTermsScreen />
        </Wrapper>
      )
      expect(screen.getByTestId('admin-unauthorized-view')).toBeTruthy()
      expect(screen.getByText('غير مصرح')).toBeTruthy()
      expect(adminModerationApi.listBannedTerms).not.toHaveBeenCalled()
    })
  })

  describe('Req 3 & 7: Reports List screen (filters, rows, 403 server error)', () => {
    it('loads OPEN reports by default, renders preview/count/Arabic reason, and filters by status & targetType', async () => {
      useAuthStore.setState({ user: makeUser('MODERATOR') })
      ;(adminModerationApi.listReports as jest.Mock).mockResolvedValue({
        data: {
          items: [
            {
              representativeReportId: 'rep-1',
              targetType: 'LISTING',
              targetId: 'car-1',
              targetModel: 'listing',
              status: 'OPEN',
              source: 'USER',
              reporterCount: 4,
              topReason: 'SCAM',
              firstReportedAt: '2026-12-02T09:00:00.000Z',
              lastReportedAt: '2026-12-02T10:00:00.000Z',
              targetPreview: {
                exists: true,
                title: 'نيسان باترول 2021',
                firstImage: null,
                hiddenByModeration: true,
                owner: null,
              },
            },
          ],
          meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
        },
      })

      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <AdminReportsScreen />
        </Wrapper>
      )

      await waitFor(() => {
        expect(screen.getByTestId('admin-report-row-rep-1')).toBeTruthy()
      })
      expect(screen.getByText('نيسان باترول 2021')).toBeTruthy()
      expect(screen.getByText('احتيال أو نصب')).toBeTruthy()
      expect(screen.getByTestId('admin-report-hidden-rep-1')).toBeTruthy()
      expect(screen.queryByTestId('admin-reports-banned-terms-btn')).toBeNull()

      await fireEvent.press(screen.getByTestId('admin-status-filter-ACTIONED'))
      await waitFor(() => {
        expect(adminModerationApi.listReports).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'ACTIONED', page: 1 })
        )
      })

      await fireEvent.press(screen.getByTestId('admin-target-filter-REVIEW'))
      await waitFor(() => {
        expect(adminModerationApi.listReports).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'ACTIONED', targetType: 'REVIEW', page: 1 })
        )
      })
    })

    it('handles server 403 error gracefully even if client role is staff', async () => {
      useAuthStore.setState({ user: makeUser('ADMIN') })
      ;(adminModerationApi.listReports as jest.Mock).mockRejectedValueOnce({
        response: { status: 403, data: {} },
      })

      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <AdminReportsScreen />
        </Wrapper>
      )

      await waitFor(() => {
        expect(screen.getByTestId('admin-reports-error')).toBeTruthy()
      })
      expect(screen.getByText(ADMIN_ERROR_MESSAGES_AR.FORBIDDEN)).toBeTruthy()
    })
  })

  describe('Req 4 & 5: Report Detail, BAN visibility, SUSPEND days, confirmation, 409 refresh, and direct hide/restore', () => {
    it('hides BAN_OWNER for MODERATOR, validates SUSPEND_OWNER days + note, confirms, and resolves', async () => {
      useAuthStore.setState({ user: makeUser('MODERATOR') })
      ;(adminModerationApi.getReportDetail as jest.Mock).mockResolvedValue({
        data: makeReportDetail(),
      })
      ;(adminModerationApi.resolveReport as jest.Mock).mockResolvedValueOnce({
        data: {
          reportId: 'rep-100',
          targetType: 'LISTING',
          targetId: 'car-99',
          action: 'SUSPEND_OWNER',
          status: 'ACTIONED',
          closedCount: 1,
          resolvedAt: '2026-12-02T12:00:00.000Z',
        },
      })

      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <AdminReportDetailScreen />
        </Wrapper>
      )

      await waitFor(() => {
        expect(screen.getByTestId('admin-detail-decision-card')).toBeTruthy()
      })

      // Server-masked owner contact shown verbatim
      expect(screen.getByTestId('admin-detail-owner-phone')).toBeTruthy()
      expect(screen.getByText('الهاتف: +968***67')).toBeTruthy()
      expect(screen.getByText('البريد: s***@domain.com')).toBeTruthy()

      // BAN_OWNER MUST be hidden for MODERATOR
      expect(screen.queryByTestId('admin-action-btn-BAN_OWNER')).toBeNull()

      // Select SUSPEND_OWNER without days/note -> inline errors, no API call
      await fireEvent.press(screen.getByTestId('admin-action-btn-SUSPEND_OWNER'))
      await fireEvent.press(screen.getByTestId('admin-resolve-submit-btn'))

      expect(screen.getByTestId('admin-suspend-days-error')).toBeTruthy()
      expect(screen.getByTestId('admin-note-error')).toBeTruthy()
      expect(adminModerationApi.resolveReport).not.toHaveBeenCalled()

      // Fill valid days + note -> opens confirm dialog naming action & target
      await fireEvent.changeText(screen.getByTestId('admin-suspend-days-input'), '7')
      await fireEvent.changeText(screen.getByTestId('admin-resolve-note-input'), 'مخالفة شروط الإعلان')
      await fireEvent.press(screen.getByTestId('admin-resolve-submit-btn'))

      expect(confirmSpy).toHaveBeenCalledTimes(1)
      const confirmArg = confirmSpy.mock.calls[0][0]
      expect(confirmArg.message).toContain('إيقاف الحساب مؤقتاً')
      expect(confirmArg.message).toContain('تويوتا كامري 2022')

      await act(async () => {
        await confirmArg.onConfirm?.()
      })

      await waitFor(() => {
        expect(adminModerationApi.resolveReport).toHaveBeenCalledWith('rep-100', {
          action: 'SUSPEND_OWNER',
          note: 'مخالفة شروط الإعلان',
          suspendDays: 7,
        })
      })
      expect(mockBack).toHaveBeenCalledTimes(1)
    })

    it('shows BAN_OWNER for ADMIN and refreshes report on 409 REPORT_ALREADY_RESOLVED', async () => {
      useAuthStore.setState({ user: makeUser('ADMIN') })
      ;(adminModerationApi.getReportDetail as jest.Mock).mockResolvedValue({
        data: makeReportDetail(),
      })
      ;(adminModerationApi.resolveReport as jest.Mock).mockRejectedValueOnce({
        response: { status: 409, data: { code: 'REPORT_ALREADY_RESOLVED' } },
      })

      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <AdminReportDetailScreen />
        </Wrapper>
      )

      await waitFor(() => {
        expect(screen.getByTestId('admin-action-btn-BAN_OWNER')).toBeTruthy()
      })

      await fireEvent.press(screen.getByTestId('admin-action-btn-BAN_OWNER'))
      await fireEvent.changeText(screen.getByTestId('admin-resolve-note-input'), 'حظر بسبب احتيال')
      await fireEvent.press(screen.getByTestId('admin-resolve-submit-btn'))

      const confirmArg = confirmSpy.mock.calls[0][0]
      await act(async () => {
        await confirmArg.onConfirm?.()
      })

      await waitFor(() => {
        expect(toastShowSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            kind: 'info',
            title: ADMIN_ERROR_MESSAGES_AR.REPORT_ALREADY_RESOLVED,
          })
        )
      })
      expect(adminModerationApi.getReportDetail).toHaveBeenCalledTimes(2)
    })

    it('handles direct hide with alreadyInState as info toast and hides restore button for MESSAGE targets', async () => {
      useAuthStore.setState({ user: makeUser('ADMIN') })
      ;(adminModerationApi.getReportDetail as jest.Mock).mockResolvedValueOnce({
        data: makeReportDetail({
          report: {
            ...makeReportDetail().report,
            targetType: 'MESSAGE',
            targetId: 'msg-55',
            targetModel: null,
          },
        }),
      })
      ;(adminModerationApi.hideMessage as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 'msg-55',
          conversationId: 'conv-1',
          isDeleted: true,
          moderatedAt: '2026-12-02T12:00:00.000Z',
          alreadyInState: true,
        },
      })

      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <AdminReportDetailScreen />
        </Wrapper>
      )

      await waitFor(() => {
        expect(screen.getByTestId('admin-direct-hide-btn')).toBeTruthy()
      })
      // No restore button for MESSAGE targets
      expect(screen.queryByTestId('admin-direct-restore-btn')).toBeNull()

      await fireEvent.changeText(screen.getByTestId('admin-direct-reason-input'), 'رسالة مخالفة')
      await fireEvent.press(screen.getByTestId('admin-direct-hide-btn'))

      const confirmArg = confirmSpy.mock.calls[0][0]
      await act(async () => {
        await confirmArg.onConfirm?.()
      })

      await waitFor(() => {
        expect(adminModerationApi.hideMessage).toHaveBeenCalledWith('msg-55', {
          reason: 'رسالة مخالفة',
        })
      })
      expect(toastShowSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'info',
          title: 'المحتوى مخفي بالفعل',
        })
      )
    })
  })

  describe('Req 6: Banned Terms screen (ADMIN only, fake terms only)', () => {
    it('lists, adds, and deletes fake banned terms with confirmation', async () => {
      useAuthStore.setState({ user: makeUser('ADMIN') })
      ;(adminModerationApi.listBannedTerms as jest.Mock).mockResolvedValue({
        data: {
          items: [
            {
              id: 'bt-1',
              term: 'test-term-a',
              normalized: 'test-term-a',
              severity: 'BLOCK',
              createdById: 'u-ADMIN',
              createdAt: '2026-12-02T10:00:00.000Z',
            },
          ],
          meta: { total: 1, page: 1, limit: 50, totalPages: 1 },
        },
      })
      ;(adminModerationApi.createBannedTerm as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 'bt-2',
          term: 'test-term-b',
          normalized: 'test-term-b',
          severity: 'FLAG',
          createdById: 'u-ADMIN',
          createdAt: '2026-12-02T11:00:00.000Z',
        },
      })
      ;(adminModerationApi.deleteBannedTerm as jest.Mock).mockResolvedValueOnce({
        data: { id: 'bt-1', deleted: true },
      })

      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <AdminBannedTermsScreen />
        </Wrapper>
      )

      await waitFor(() => {
        expect(screen.getByTestId('banned-term-row-bt-1')).toBeTruthy()
      })
      expect(screen.getByText('test-term-a')).toBeTruthy()

      // Add fake term with FLAG severity
      await fireEvent.changeText(screen.getByTestId('banned-term-input'), 'test-term-b')
      await fireEvent.press(screen.getByTestId('banned-term-severity-FLAG'))
      await fireEvent.press(screen.getByTestId('banned-term-add-btn'))

      await waitFor(() => {
        expect(adminModerationApi.createBannedTerm).toHaveBeenCalledWith({
          term: 'test-term-b',
          severity: 'FLAG',
        })
      })

      // Delete with confirmation
      await fireEvent.press(screen.getByTestId('banned-term-delete-bt-1'))
      expect(confirmSpy).toHaveBeenCalledTimes(1)
      await act(async () => {
        await confirmSpy.mock.calls[0][0].onConfirm?.()
      })

      await waitFor(() => {
        expect(adminModerationApi.deleteBannedTerm).toHaveBeenCalledWith('bt-1')
      })
    })
  })

  describe('D-493 Part C: FloatingGlassTopBar across admin moderation screens', () => {
    it('renders FloatingGlassTopBar on reports list with ADMIN-only trailing action and back handler', async () => {
      ;(adminModerationApi.listReports as jest.Mock).mockResolvedValue({
        data: { items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 1 } },
      })

      useAuthStore.setState({ user: makeUser('ADMIN') })
      const WrapperAdmin = createWrapper()
      const adminScreen = await render(
        <WrapperAdmin>
          <AdminReportsScreen />
        </WrapperAdmin>
      )
      expect(adminScreen.getByTestId('admin-reports-top-bar')).toBeTruthy()
      expect(adminScreen.getByTestId('admin-reports-banned-terms-btn')).toBeTruthy()
      await fireEvent.press(adminScreen.getByTestId('admin-reports-back'))
      expect(mockBack).toHaveBeenCalledTimes(1)

      await cleanup()
      useAuthStore.setState({ user: makeUser('MODERATOR') })
      const WrapperMod = createWrapper()
      const modScreen = await render(
        <WrapperMod>
          <AdminReportsScreen />
        </WrapperMod>
      )
      expect(modScreen.getByTestId('admin-reports-top-bar')).toBeTruthy()
      expect(modScreen.getByTestId('admin-reports-top-bar-spacer')).toBeTruthy()
      expect(modScreen.queryByTestId('admin-reports-banned-terms-btn')).toBeNull()
    })

    it('renders FloatingGlassTopBar on report details and banned terms with working back handler', async () => {
      ;(adminModerationApi.getReportDetail as jest.Mock).mockResolvedValue({
        data: makeReportDetail(),
      })
      ;(adminModerationApi.listBannedTerms as jest.Mock).mockResolvedValue({
        data: { items: [], meta: { total: 0, page: 1, limit: 50, totalPages: 1 } },
      })

      useAuthStore.setState({ user: makeUser('ADMIN') })
      const DetailWrapper = createWrapper()
      const detailScreen = await render(
        <DetailWrapper>
          <AdminReportDetailScreen />
        </DetailWrapper>
      )
      await waitFor(() => {
        expect(detailScreen.getByTestId('admin-report-detail-top-bar')).toBeTruthy()
      })
      expect(detailScreen.getByTestId('admin-report-detail-top-bar-spacer')).toBeTruthy()
      await fireEvent.press(detailScreen.getByTestId('admin-report-detail-back'))
      expect(mockBack).toHaveBeenCalledTimes(1)

      await cleanup()
      const TermsWrapper = createWrapper()
      const termsScreen = await render(
        <TermsWrapper>
          <AdminBannedTermsScreen />
        </TermsWrapper>
      )
      await waitFor(() => {
        expect(termsScreen.getByTestId('admin-banned-terms-top-bar')).toBeTruthy()
      })
      expect(termsScreen.getByTestId('admin-banned-terms-top-bar-spacer')).toBeTruthy()
      await fireEvent.press(termsScreen.getByTestId('admin-banned-terms-back'))
      expect(mockBack).toHaveBeenCalledTimes(2)
    })
  })
})
