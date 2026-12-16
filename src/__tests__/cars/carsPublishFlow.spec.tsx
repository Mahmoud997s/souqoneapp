import React from 'react'
import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AxiosError, AxiosHeaders } from 'axios'
import { makeAuthUser } from '../helpers/typedFixtures'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import NewCarListingScreen from '../../../app/cars/new'
import { listingsApi } from '../../api/listings'
import { uploadsApi } from '../../api/uploads'
import { carsApi } from '../../api/cars'
import { router } from 'expo-router'
import { useCarWizardStore } from '../../store/carWizardStore'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import * as listingKeysModule from '../../utils/listing-detail/queryKeys'

jest.setTimeout(30000)

jest.mock('../../api/listings')
jest.mock('../../api/cars', () => ({
  carsApi: {
    getBrands: jest.fn().mockResolvedValue([]),
    getModels: jest.fn().mockResolvedValue([]),
    getTrims: jest.fn().mockResolvedValue([]),
  },
}))

jest.mock('../../api/uploads', () => ({
  uploadsApi: {
    single: jest.fn().mockResolvedValue({ data: { url: 'https://cdn.souqone.om/car1.jpg' } }),
  },
}))

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
  ImageManipulator: {
    manipulate: jest.fn((uri: string) => ({
      resize: jest.fn().mockReturnThis(),
      renderAsync: jest.fn().mockResolvedValue({
        saveAsync: jest.fn().mockResolvedValue({ uri, width: 1600, height: 1200 }),
      }),
    })),
  },
}))

jest.mock('expo-blur', () => ({
  BlurView: ({ children }: any) => <>{children}</>,
}))

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => <>{children}</>,
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 40, bottom: 20, left: 0, right: 0 }),
}))

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
  },
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
  }),
  useLocalSearchParams: jest.fn(() => ({})),
  Stack: {
    Screen: () => null,
  },
}))

jest.mock('../../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn(),
  },
}))

jest.mock('../../hooks/useProfilePhoneGuard', () => ({
  useProfilePhoneGuard: () => ({
    hasPhone: true,
    checking: false,
    checkPhone: jest.fn().mockResolvedValue(true),
  }),
}))

describe('Cars Publish Flow (K7, S5 & 429 error handling)', () => {
  let queryClient: QueryClient
  let invalidateSpy: jest.SpyInstance

  const validCarData = {
    dealType: 'SALE' as const,
    title: 'سيارة تويوتا كامري 2022 بحالة ممتازة',
    description: 'سيارة نظيفة جداً استخدام شخصي بدون حوادث',
    brandId: 'toyota',
    carModelId: 'camry',
    year: '2022',
    condition: 'USED' as const,
    mileage: '45000',
    fuelType: 'PETROL',
    bodyType: 'SEDAN',
    driveType: 'FWD',
    transmission: 'AUTOMATIC',
    exteriorColor: 'WHITE',
    governorateId: 1,
    wilayaId: 10,
    price: '8500',
    images: [{ uri: 'https://cdn.souqone.om/car1.jpg' }],
  }

  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })

    invalidateSpy = jest
      .spyOn(listingKeysModule, 'invalidateCarListingQueries')
      .mockResolvedValue(undefined)

    useAuthStore.setState({
      user: makeAuthUser({ id: 'u1', phone: '+96891234567' }),
    })

    useCarWizardStore.getState().resetForm()
  })

  afterEach(async () => {
    invalidateSpy.mockRestore()
    cleanup()
    await new Promise((r) => setTimeout(r, 100))
    await AsyncStorage.clear()
  })

  async function renderScreen() {
    return render(
      <QueryClientProvider client={queryClient}>
        <NewCarListingScreen />
      </QueryClientProvider>
    )
  }

  it('invalidates car listing queries and shows PublishSuccessView on success', async () => {
    ;(listingsApi.create as jest.Mock).mockResolvedValueOnce({
      data: { id: 'car-new-999' },
    })

    useCarWizardStore.setState({
      currentStep: 5,
      formData: {
        ...useCarWizardStore.getState().formData,
        ...validCarData,
      },
    })

    await renderScreen()

    const submitBtn = await screen.findByTestId('car-wizard-submit-btn')
    expect(submitBtn).toBeTruthy()

    await act(async () => {
      fireEvent.press(submitBtn)
    })

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith(expect.any(QueryClient), 'car-new-999')
      expect(screen.getByTestId('publish-success-view')).toBeTruthy()
    })
    expect(screen.getByText('تم نشر إعلانك بنجاح!')).toBeTruthy()
  })

  it('handles 429 rate limit error using getPublishRateLimitErrorMessage', async () => {
    ;(listingsApi.create as jest.Mock).mockRejectedValueOnce(
      new AxiosError('Rate limit', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 429,
        statusText: 'Too Many Requests',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { code: 'PUBLISH_RATE_LIMIT_DAILY_REACHED' },
      })
    )

    useCarWizardStore.setState({
      currentStep: 5,
      formData: {
        ...useCarWizardStore.getState().formData,
        ...validCarData,
      },
    })

    await renderScreen()

    const submitBtn = await screen.findByTestId('car-wizard-submit-btn')
    expect(submitBtn).toBeTruthy()

    await act(async () => {
      fireEvent.press(submitBtn)
    })

    await waitFor(() => {
      expect(toastService.show).toHaveBeenCalledWith(expect.objectContaining({
        kind: 'error',
        title: 'وصلت للحد اليومي للنشر، جرّب غداً.',
      }))
    })
  })

  it('uploads local images in parallel (max 3 in-flight), displays progress, and preserves URL order', async () => {
    let inFlight = 0
    let maxInFlight = 0
    let callSeq = 0
    const deferreds: Array<{ idx: number; resolve: (val: unknown) => void }> = []

    ;(uploadsApi.single as jest.Mock).mockImplementation(() => {
      const idx = callSeq
      callSeq += 1
      inFlight += 1
      maxInFlight = Math.max(maxInFlight, inFlight)
      return new Promise((resolve) => {
        deferreds.push({
          idx,
          resolve: (val: unknown) => {
            inFlight -= 1
            resolve(val)
          },
        })
      })
    })
    ;(listingsApi.create as jest.Mock).mockResolvedValueOnce({ data: { id: 'car-parallel-1' } })

    const localImages = [0, 1, 2, 3, 4].map((i) => ({
      uri: `file:///DCIM/car-${i}.jpg`,
      width: 2400,
      height: 1800,
    }))

    useCarWizardStore.setState({
      currentStep: 5,
      formData: {
        ...useCarWizardStore.getState().formData,
        ...validCarData,
        existingImages: [{ id: 'ex-1', url: 'https://cdn.souqone.om/existing-0.jpg', isPrimary: true }],
        images: localImages as typeof validCarData.images,
      },
    })

    await renderScreen()

    const submitBtn = await screen.findByTestId('car-wizard-submit-btn')
    await act(async () => {
      fireEvent.press(submitBtn)
    })

    // First 3 uploads should be in flight concurrently, and progress banner should be visible
    await waitFor(() => {
      expect(deferreds).toHaveLength(3)
      expect(screen.getByTestId('car-upload-progress-text').props.children).toBe('جاري رفع الصور 0 من 5')
    })
    expect(maxInFlight).toBe(3)

    // Resolve index 2 and 1 before 0 (out-of-order completion)
    await act(async () => {
      deferreds[2].resolve({ data: { url: 'https://cdn.souqone.om/uploaded-2.jpg' } })
      deferreds[1].resolve({ data: { url: 'https://cdn.souqone.om/uploaded-1.jpg' } })
    })

    await waitFor(() => {
      expect(deferreds).toHaveLength(5)
    })

    await act(async () => {
      deferreds[4].resolve({ data: { url: 'https://cdn.souqone.om/uploaded-4.jpg' } })
      deferreds[3].resolve({ data: { url: 'https://cdn.souqone.om/uploaded-3.jpg' } })
      deferreds[0].resolve({ data: { url: 'https://cdn.souqone.om/uploaded-0.jpg' } })
    })

    await waitFor(() => {
      expect(listingsApi.create).toHaveBeenCalledTimes(1)
    })

    const createPayload = (listingsApi.create as jest.Mock).mock.calls[0][0]
    expect(createPayload.images).toEqual([
      'https://cdn.souqone.om/existing-0.jpg',
      'https://cdn.souqone.om/uploaded-0.jpg',
      'https://cdn.souqone.om/uploaded-1.jpg',
      'https://cdn.souqone.om/uploaded-2.jpg',
      'https://cdn.souqone.om/uploaded-3.jpg',
      'https://cdn.souqone.om/uploaded-4.jpg',
    ])
  })
})
