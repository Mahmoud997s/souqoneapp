import React from 'react'
import { render, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ServiceDetailScreen from '../../../app/services/[id]'
import EditListingLoader from '../../../app/post/edit/[id]'
import { useServiceWizardStore } from '../../store/serviceWizardStore'
import { useAuthStore } from '../../store/authStore'
import { servicesApi } from '../../api/services'
import { toastService } from '../../store/toastStore'
import { router } from 'expo-router'
import type { ServiceDetailResponse } from '../../types/serviceDetailResponse.types'

const mockServiceData: ServiceDetailResponse = {
  id: 'srv-999',
  title: 'كراج الفخامة لصيانة وبرمجة السيارات',
  slug: 'fakhama-service',
  description: 'صيانة محركات وجيربوكس مع ضمان سنة كاملة وفحص كمبيوتر متقدم',
  serviceType: 'MAINTENANCE',
  providerType: 'WORKSHOP',
  providerName: 'كراج الفخامة',
  specializations: ['تغيير زيت وفلاتر', 'ميكانيكا عامة', 'فحص كمبيوتر شامل'],
  isHomeService: true,
  workingHoursOpen: '08:00',
  workingHoursClose: '20:00',
  workingDays: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'],
  priceFrom: 25,
  priceTo: 150,
  currency: 'OMR',
  contactPhone: 'test-contact',
  whatsapp: null,
  website: 'https://alfakhama.om',
  status: 'ACTIVE',
  hiddenByOwnerStatus: false,
  viewCount: 24,
  userId: 'user-owner-123',
  governorateId: 1,
  wilayaId: 101,
  governorateRef: { id: 1, nameAr: 'مسقط', nameEn: 'Muscat', isActive: true },
  wilayaRef: {
    id: 101,
    nameAr: 'السيب',
    nameEn: 'Seeb',
    isActive: true,
    governorateId: 1,
  },
  address: 'المعبيلة الصناعية - شارع 10',
  latitude: 23.588,
  longitude: 58.3829,
  version: 1,
  deletedAt: null,
  createdAt: '2026-10-20T00:00:00.000Z',
  updatedAt: '2026-10-20T00:00:00.000Z',
  images: [
    { id: 'img-1', url: 'https://cdn.example.com/srv1.jpg', isPrimary: true, order: 0 },
    { id: 'img-2', url: 'https://cdn.example.com/srv2.jpg', isPrimary: false, order: 1 },
  ],
  user: {
    id: 'user-owner-123',
    username: 'fakhama_auto',
    displayName: 'كراج الفخامة',
    avatarUrl: null,
    isVerified: true,
    governorate: 'مسقط',
    createdAt: '2024-03-01T00:00:00.000Z',
  },
}

function renderWithQueryClient(element: React.ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}>{element}</QueryClientProvider>)
}

jest.mock('expo-router', () => {
  const sharedRouter = {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }
  return require('../helpers/mockExpoRouter').createExpoRouterMock({
    router: sharedRouter,
    useRouter: () => sharedRouter,
    useLocalSearchParams: () => ({ id: 'srv-999', type: 'service' }),
  })
})

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 40, bottom: 20, left: 0, right: 0 }),
}))

jest.mock('expo-image', () => ({
  Image: ({ source, ...props }: any) => <>{props.children}</>,
}))

jest.mock('../../hooks/useServices', () => ({
  useService: () => ({
    data: mockServiceData,
    isLoading: false,
    isError: false,
  }),
}))

jest.mock('../../api/services', () => ({
  servicesApi: {
    getById: jest.fn(),
    remove: jest.fn(),
  },
}))

jest.mock('../../hooks/listing-detail/useSimilarListings', () => ({
  useVerticalSimilarListings: () => ({
    items: [],
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
}))
jest.mock('../../hooks/listing-detail/useSellerReviewSummary', () => ({
  useSellerReviewSummary: () => ({
    averageRating: null,
    reviewCount: 0,
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
}))

jest.mock('../../hooks/listing-detail/useFavoriteToggle', () => ({
  useFavoriteToggle: () => ({
    isFavorite: false,
    isBusy: false,
    toggle: jest.fn(),
  }),
}))

jest.mock('../../hooks/listing-detail/useListingContact', () => ({
  useListingContact: () => ({
    busy: false,
    call: jest.fn(),
    whatsApp: jest.fn(),
    chat: jest.fn(),
  }),
}))

jest.mock('../../store/toastStore', () => ({
  toastService: {
    confirm: jest.fn(({ onConfirm }: { onConfirm?: () => void }) => {
      if (onConfirm) onConfirm()
    }),
    show: jest.fn(),
  },
}))

describe('Services Edit Flow (Phase 5)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(servicesApi.getById as jest.Mock).mockResolvedValue({ data: mockServiceData })
    ;(servicesApi.remove as jest.Mock).mockResolvedValue({})
    useAuthStore.setState({
      user: { id: 'user-owner-123', email: 'owner@souqone.com' } as any,
    })
    useServiceWizardStore.getState().reset()
  })

  afterEach(() => {
    cleanup()
  })

  describe('ServiceDetailScreen Edit button', () => {
    it('renders Edit button for the owner and populates serviceWizardStore on press', async () => {
      await renderWithQueryClient(<ServiceDetailScreen />)

      const editBtn = screen.getByText('تعديل')
      expect(editBtn).toBeTruthy()

      await act(async () => {
        fireEvent.press(editBtn)
      })

      const state = useServiceWizardStore.getState()
      expect(state.formData.editMode).toBe(true)
      expect(state.formData.editListingId).toBe('srv-999')
      expect(state.formData.title).toBe('كراج الفخامة لصيانة وبرمجة السيارات')
      expect(state.formData.serviceType).toBe('MAINTENANCE')
      expect(state.formData.providerType).toBe('WORKSHOP')
      expect(state.formData.providerName).toBe('كراج الفخامة')
      expect(state.formData.specializations).toEqual([
        'تغيير زيت وفلاتر',
        'ميكانيكا عامة',
        'فحص كمبيوتر شامل',
      ])
      expect(state.formData.isHomeService).toBe(true)
      expect(state.formData.workingHoursOpen).toBe('08:00')
      expect(state.formData.workingHoursClose).toBe('20:00')
      expect(state.formData.workingDays).toEqual([
        'السبت',
        'الأحد',
        'الاثنين',
        'الثلاثاء',
        'الأربعاء',
        'الخميس',
      ])
      expect(state.formData.priceFrom).toBe(25)
      expect(state.formData.priceTo).toBe(150)
      expect(state.formData.governorateId).toBe(1)
      expect(state.formData.wilayaId).toBe(101)
      expect(state.formData.governorateNameAr).toBe('مسقط')
      expect(state.formData.wilayaNameAr).toBe('السيب')
      expect(state.formData.existingImages).toEqual([
        { id: 'img-1', url: 'https://cdn.example.com/srv1.jpg' },
        { id: 'img-2', url: 'https://cdn.example.com/srv2.jpg' },
      ])

      // Confirm that no version property is set anywhere
      expect((state.formData as any).version).toBeUndefined()

      // Confirm navigation
      expect(router.push).toHaveBeenCalledWith('/services/new')
    })
  })

  describe('ServiceDetailScreen Delete button', () => {
    it('shows confirmation dialog and deletes service on confirm', async () => {
      await renderWithQueryClient(<ServiceDetailScreen />)

      const deleteBtn = screen.getByText('حذف')
      expect(deleteBtn).toBeTruthy()

      await act(async () => {
        fireEvent.press(deleteBtn)
      })

      expect(toastService.confirm).toHaveBeenCalledWith(expect.objectContaining({
        title: 'حذف الإعلان',
        message: 'هل أنت متأكد من رغبتك في حذف هذا الإعلان نهائياً؟',
        onConfirm: expect.any(Function),
        confirmLabel: 'حذف',
        cancelLabel: 'إلغاء',
        intent: 'danger',
      }))

      expect(servicesApi.remove).toHaveBeenCalledWith('srv-999')
      expect(toastService.show).toHaveBeenCalledWith(expect.objectContaining({
        kind: 'success',
        title: 'تم حذف الإعلان',
      }))
      expect(router.back).toHaveBeenCalled()
    })

    it('handles delete error gracefully and displays unified Arabic fallback alert without crashing', async () => {
      ;(servicesApi.remove as jest.Mock).mockRejectedValueOnce(new Error('Network error on delete'))

      await renderWithQueryClient(<ServiceDetailScreen />)

      const deleteBtn = screen.getByText('حذف')
      await act(async () => {
        fireEvent.press(deleteBtn)
      })

      expect(servicesApi.remove).toHaveBeenCalledWith('srv-999')
      expect(toastService.show).toHaveBeenCalledWith(expect.objectContaining({
        kind: 'error',
        title: 'تعذّر تنفيذ الإجراء. حاول مرة أخرى.',
      }))
    })
  })

  describe('EditListingLoader route (/post/edit/[id])', () => {
    it('fetches service and routes to /services/new with setEditMode', async () => {
      await render(<EditListingLoader />)

      await waitFor(() => {
        expect(router.replace).toHaveBeenCalledWith('/services/new')
      })

      const state = useServiceWizardStore.getState()
      expect(state.formData.editMode).toBe(true)
      expect(state.formData.editListingId).toBe('srv-999')
      expect(state.formData.title).toBe('كراج الفخامة لصيانة وبرمجة السيارات')
      expect(state.formData.serviceType).toBe('MAINTENANCE')
      expect(state.formData.providerType).toBe('WORKSHOP')
      expect(state.formData.specializations).toEqual([
        'تغيير زيت وفلاتر',
        'ميكانيكا عامة',
        'فحص كمبيوتر شامل',
      ])
    })
  })
})
