import React from 'react'
import { mapBusBackendErrors } from '../../features/listing-form/sections/buses/backendErrors'
import { mapEquipmentBackendErrors } from '../../features/listing-form/sections/equipment/backendErrors'
import { render, fireEvent, waitFor, cleanup, renderHook, act } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { apiClient } from '../../api/client'
import { useTermsGateStore } from '../../store/termsGateStore'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import { handlePublishMutationError } from '../../utils/publishErrorDialog'
import { mapCarBackendErrors } from '../../features/listing-form/sections/cars/backendErrors'
import { mapPartBackendErrors } from '../../features/listing-form/sections/parts/backendErrors'
import { mapOperatorBackendErrors } from '../../features/listing-form/sections/operators/backendErrors'
import { mapServiceBackendErrors } from '../../features/listing-form/sections/services/backendErrors'
import { mapProfileBackendErrors } from '../../utils/profileValidation'
import { useListingContact } from '../../hooks/useListingContact'
import { useChatRoomLogic } from '../../hooks/useChatRoomLogic'
import { useChatMessagesStore } from '../../store/chatMessagesStore'
import { chatApi } from '../../api/chat'
import { reviewsApi } from '../../api/reviews'
import ReviewsScreen from '../../../app/reviews/[entityId]'
import { logError } from '../../utils/safeLog'
import {
  CONTENT_BLOCKED_FIELD_MESSAGE_AR,
  TERMS_NOT_ACCEPTED_MESSAGE_AR,
} from '../../utils/termsAndContentErrors'

jest.mock('@shopify/flash-list', () => jest.requireActual('../../features/browse/__tests__/browseList').flashListOfViews())

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({
    entityId: 'seller-1',
    type: 'USER',
    write: 'true',
  }),
}))

jest.mock('../../api/chat', () => ({
  chatApi: {
    createRoom: jest.fn(),
    sendMessage: jest.fn(),
    getMessages: jest.fn().mockResolvedValue({ data: [] }),
  },
}))

jest.mock('../../api/reviews', () => ({
  reviewsApi: {
    getByEntity: jest.fn().mockResolvedValue({ data: [] }),
    create: jest.fn(),
  },
}))

jest.mock('../../api/contact', () => ({
  contactApi: {
    getContact: jest.fn(),
  },
}))

jest.mock('../../services/socket', () => ({
  getSocket: jest.fn(() => null),
  socketService: {
    listen: jest.fn(),
    off: jest.fn(),
  },
}))

jest.mock('../../services/ChatSyncService', () => ({
  ChatSyncService: {
    joinRoom: jest.fn(),
    leaveRoom: jest.fn(),
  },
}))

jest.mock('../../hooks/useChat', () => ({
  useChatMessagesInfinite: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
    isRefetchError: false,
    isRefetching: false,
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  }),
}))

jest.mock('../../hooks/useRequireAuth', () => ({
  useRequireAuth: () => ({
    requireAuth: (_redirect: string, cb: () => void) => cb(),
  }),
}))

jest.mock('../../utils/safeLog', () => ({
  logError: jest.fn(),
  logWarn: jest.fn(),
}))

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

function makeTermsNotAcceptedError() {
  return {
    config: { url: '/listings', method: 'post' },
    response: {
      status: 403,
      data: {
        statusCode: 403,
        code: 'TERMS_NOT_ACCEPTED',
        message: 'يجب الموافقة على الشروط والأحكام',
      },
    },
  }
}

function makeContentBlockedError(fields: string[], topMessage = 'النص فيه كلمات غير مسموح بيها') {
  return {
    response: {
      status: 400,
      data: {
        statusCode: 400,
        message: topMessage,
        fieldErrors: fields.map((field) => ({ field, code: 'CONTENT_BLOCKED' })),
      },
    },
  }
}

describe('D-412 Req 5 & 6: Central 403 TERMS_NOT_ACCEPTED + CONTENT_BLOCKED across all verticals', () => {
  const toastShowSpy = jest.spyOn(toastService, 'show')

  beforeEach(() => {
    jest.clearAllMocks()
    useTermsGateStore.getState().reset()
    useChatMessagesStore.setState({ messagesByRoom: {} })
    useAuthStore.setState({
      user: {
        id: 'u-1',
        username: 'tester',
        email: 'tester@example.com',
        role: 'USER',
        isVerified: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        termsVersion: null,
        currentTermsVersion: '2026-12-01',
      },
      isLoggedIn: true,
      isGuest: false,
      isLoading: false,
    })
  })

  afterEach(async () => {
    await cleanup()
  })

  describe('Req 5: Central 403 TERMS_NOT_ACCEPTED handling (no auto-retry)', () => {
    it('response interceptor opens TermsAcceptanceModal on 403 TERMS_NOT_ACCEPTED and rejects without retry', async () => {
      const responseHandlers = (
        apiClient.interceptors.response as unknown as {
          handlers: Array<{ rejected?: (err: unknown) => Promise<unknown> }>
        }
      ).handlers
      const errorHandler = responseHandlers.find((h) => typeof h?.rejected === 'function')?.rejected
      expect(errorHandler).toBeDefined()

      const err = makeTermsNotAcceptedError()
      await expect(errorHandler!(err)).rejects.toBe(err)

      expect(useTermsGateStore.getState().visible).toBe(true)
      expect(useTermsGateStore.getState().reason).toBe('action_blocked')
      expect(toastShowSpy).not.toHaveBeenCalled()
    })

    it('Family 1 (Listings): handlePublishMutationError opens terms modal without duplicate error toast or retry', () => {
      const onRetry = jest.fn()
      const onFieldErrors = jest.fn()

      handlePublishMutationError({
        error: makeTermsNotAcceptedError(),
        isEdit: false,
        fallbackMessage: 'فشل النشر',
        onRetry,
        onFieldErrors,
      })

      expect(useTermsGateStore.getState().visible).toBe(true)
      expect(useTermsGateStore.getState().reason).toBe('action_blocked')
      expect(onRetry).not.toHaveBeenCalled()
      expect(onFieldErrors).not.toHaveBeenCalled()
      expect(toastShowSpy).not.toHaveBeenCalled()
    })

    it('Family 2 (Chat createRoom & sendMessage): opens terms modal and preserves unsent text without auto-retry', async () => {
      ;(chatApi.createRoom as jest.Mock).mockRejectedValueOnce(makeTermsNotAcceptedError())

      const { result: contactResult } = await renderHook(() =>
        useListingContact('LISTING', 'car-1', '/cars/car-1')
      )

      await act(async () => {
        await contactResult.current.chat()
      })

      await waitFor(() => {
        expect(chatApi.createRoom).toHaveBeenCalledTimes(1)
        expect(useTermsGateStore.getState().visible).toBe(true)
      })

      useTermsGateStore.getState().reset()
      ;(chatApi.sendMessage as jest.Mock).mockRejectedValueOnce(makeTermsNotAcceptedError())

      const { result: chatResult } = await renderHook(
        () => useChatRoomLogic('room-1', 'مرحبا'),
        { wrapper: createWrapper() }
      )

      await act(async () => {
        await chatResult.current.handleSend()
      })

      await waitFor(() => {
        expect(chatApi.sendMessage).toHaveBeenCalledTimes(1)
        expect(useTermsGateStore.getState().visible).toBe(true)
      })
      const roomMsgs = useChatMessagesStore.getState().messagesByRoom['room-1'] ?? []
      expect(roomMsgs[0]?.error).toBe(true)
      expect(roomMsgs[0]?.errorReason).toBe(TERMS_NOT_ACCEPTED_MESSAGE_AR)
    })

    it('Family 3 (Reviews): 403 TERMS_NOT_ACCEPTED opens terms modal and shows clear message without auto-retry', async () => {
      ;(reviewsApi.create as jest.Mock).mockRejectedValueOnce(makeTermsNotAcceptedError())

      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <ReviewsScreen />
        </Wrapper>
      )

      await fireEvent.press(screen.getByTestId('review-star-btn-5'))
      await fireEvent.changeText(
        screen.getByTestId('review-comment-input'),
        'تقييم ممتاز'
      )
      await fireEvent.press(screen.getByTestId('submit-review-btn'))

      await waitFor(() => {
        expect(reviewsApi.create).toHaveBeenCalledTimes(1)
        expect(useTermsGateStore.getState().visible).toBe(true)
      })
      expect(screen.getByText(TERMS_NOT_ACCEPTED_MESSAGE_AR)).toBeTruthy()
    })
  })

  describe('Req 6: CONTENT_BLOCKED (400) across ALL 6 verticals, Profile, Reviews & Chat', () => {
    it('maps CONTENT_BLOCKED across Cars, Buses, Equipment, Operators, Parts, and Services', () => {
      const carMapped = mapCarBackendErrors(
        makeContentBlockedError(['title', 'exteriorColor', 'cancellationPolicy'])
      )
      expect(carMapped.fieldErrors.title).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(carMapped.fieldErrors.exteriorColor).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(carMapped.fieldErrors.cancellationPolicy).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(carMapped.firstInvalidStep).toBe(1)

      const busMapped = mapBusBackendErrors(
        makeContentBlockedError(['plateNumber', 'contractClient'])
      )
      expect(busMapped.fieldErrors.plateNumber).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(busMapped.fieldErrors.contractClient).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(busMapped.firstInvalidStep).toBe(3)

      const equipMapped = mapEquipmentBackendErrors(
        makeContentBlockedError(['description', 'siteDetails', 'capacity'])
      )
      expect(equipMapped.fieldErrors.description).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(equipMapped.fieldErrors.siteDetails).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(equipMapped.fieldErrors.capacity).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(equipMapped.firstInvalidStep).toBe(1)

      const opMapped = mapOperatorBackendErrors(
        makeContentBlockedError(['title', 'certifications'])
      )
      expect(opMapped.fieldErrors.title).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(opMapped.fieldErrors.certifications).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(opMapped.firstInvalidStep).toBe(1)

      const partMapped = mapPartBackendErrors(
        makeContentBlockedError(['warrantyDuration', 'compatibleModels'])
      )
      expect(partMapped.fieldErrors.warrantyDuration).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(partMapped.fieldErrors.compatibleModels).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(partMapped.firstInvalidStep).toBe(3)

      const serviceMapped = mapServiceBackendErrors(
        makeContentBlockedError(['providerName', 'address'])
      )
      expect(serviceMapped.fieldErrors.providerName).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(serviceMapped.fieldErrors.address).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(serviceMapped.firstInvalidStep).toBe(1)
    })

    it('falls back to top-level message for unmapped fields and old-style 400 without fieldErrors', () => {
      const onFieldErrors = jest.fn()

      // Case A: unmapped field in fieldErrors
      handlePublishMutationError({
        error: makeContentBlockedError(['hiddenServerOnlyField'], 'النص فيه كلمات غير مسموح بيها'),
        isEdit: false,
        fallbackMessage: 'فشل النشر',
        mapBackendErrors: mapBusBackendErrors,
        onFieldErrors,
      })

      expect(onFieldErrors).not.toHaveBeenCalled()
      expect(toastShowSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'error',
          title: 'النص فيه كلمات غير مسموح بيها',
        })
      )

      toastShowSpy.mockClear()

      // Case B: old-style 400 with only top-level message and no fieldErrors
      handlePublishMutationError({
        error: {
          response: {
            status: 400,
            data: {
              statusCode: 400,
              code: 'CONTENT_BLOCKED',
              message: 'النص فيه كلمات غير مسموح بيها',
            },
          },
        },
        isEdit: true,
        fallbackMessage: 'فشل التحديث',
        mapBackendErrors: mapCarBackendErrors,
        onFieldErrors,
      })

      expect(toastShowSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'error',
          title: 'النص فيه كلمات غير مسموح بيها',
        })
      )
    })

    it('maps Profile edit CONTENT_BLOCKED inline for displayName/bio and nonFieldErrors for unmapped fields', () => {
      const mapped = mapProfileBackendErrors(
        makeContentBlockedError(['displayName', 'bio', 'username'])
      )
      expect(mapped.fieldErrors.displayName).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(mapped.fieldErrors.bio).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      expect(mapped.nonFieldErrors).toContain(CONTENT_BLOCKED_FIELD_MESSAGE_AR)

      const oldStyle = mapProfileBackendErrors({
        response: {
          status: 400,
          data: { message: 'النص فيه كلمات غير مسموح بيها' },
        },
      })
      expect(oldStyle.nonFieldErrors).toContain('النص فيه كلمات غير مسموح بيها')
    })

    it('surfaces CONTENT_BLOCKED clearly on Reviews screen', async () => {
      ;(reviewsApi.create as jest.Mock).mockRejectedValueOnce(
        makeContentBlockedError(['comment'])
      )

      const Wrapper = createWrapper()
      const screen = await render(
        <Wrapper>
          <ReviewsScreen />
        </Wrapper>
      )

      await fireEvent.press(screen.getByTestId('review-star-btn-5'))
      await fireEvent.changeText(
        screen.getByTestId('review-comment-input'),
        'تعليق اختباري'
      )
      await fireEvent.press(screen.getByTestId('submit-review-btn'))

      await waitFor(() => {
        expect(screen.getByText(CONTENT_BLOCKED_FIELD_MESSAGE_AR)).toBeTruthy()
      })
      expect(toastShowSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'error',
          title: CONTENT_BLOCKED_FIELD_MESSAGE_AR,
        })
      )
    })

    it('marks failed chat message with CONTENT_BLOCKED reason, shows toast, and NEVER logs blocked text', async () => {
      ;(chatApi.sendMessage as jest.Mock).mockRejectedValueOnce(
        makeContentBlockedError(['content'])
      )

      const { result } = await renderHook(
        () => useChatRoomLogic('room-blocked', 'رسالة محظورة'),
        { wrapper: createWrapper() }
      )

      await act(async () => {
        await result.current.handleSend()
      })

      await waitFor(() => {
        const msgs = useChatMessagesStore.getState().messagesByRoom['room-blocked'] ?? []
        expect(msgs[0]?.error).toBe(true)
        expect(msgs[0]?.errorReason).toBe(CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      })

      expect(toastShowSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'error',
          title: CONTENT_BLOCKED_FIELD_MESSAGE_AR,
        })
      )
      expect(logError).not.toHaveBeenCalled()
    })
  })
})
