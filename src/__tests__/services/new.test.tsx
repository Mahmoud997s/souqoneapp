import React from 'react'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react-native'
import NewServiceListingScreen from '../../../app/services/new'
import { useServiceWizardStore, defaultServiceFormData } from '../../store/serviceWizardStore'
import { toastService } from '../../store/toastStore'
import { servicesApi } from '../../api/services'
import { WORKING_DAYS_AR } from '../../constants/services'
import { router } from 'expo-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as serviceQueryKeysModule from '../../screens/services/hooks/serviceQueryKeys'

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  },
  Stack: {
    Screen: () => null,
  },
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 40, bottom: 20, left: 0, right: 0 }),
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

import { useAuthStore } from '../../store/authStore'

const mockQueryClient = new (jest.requireActual('@tanstack/react-query').QueryClient)()

jest.mock('@tanstack/react-query', () => {
  const actual = jest.requireActual('@tanstack/react-query')
  return {
    ...actual,
    useQueryClient: () => mockQueryClient,
    useMutation: ({ mutationFn }: any) => ({
      mutate: jest.fn((data, options) => {
        mutationFn(data)
        if (options?.onSuccess) options.onSuccess({ data: { id: 'srv-123' } })
      }),
      isPending: false,
    }),
  }
})

jest.mock('../../api/services', () => ({
  servicesApi: {
    create: jest.fn().mockResolvedValue({ data: { id: 'srv-123' } }),
    update: jest.fn().mockResolvedValue({ data: { id: 'srv-123' } }),
  },
}))

jest.mock('../../api/uploads', () => ({
  uploadsApi: {
    single: jest.fn().mockResolvedValue({ data: { url: 'https://cdn.example.com/img1.jpg' } }),
    removeServiceImage: jest.fn().mockResolvedValue({}),
  },
}))

jest.mock('../../store/toastStore', () => ({
  toastService: {
    confirm: jest.fn(({ onConfirm }: { onConfirm?: () => void }) => {
      if (onConfirm) onConfirm()
    }),
    show: jest.fn(),
  },
}))

describe('NewServiceListingScreen (Wizard Route)', () => {
  let invalidateSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    invalidateSpy = jest
      .spyOn(serviceQueryKeysModule, 'invalidateServiceListingQueries')
      .mockResolvedValue(undefined)
    useAuthStore.setState({ user: { id: 'u1', phone: '+96891234567' } as any })
    useServiceWizardStore.setState({
      currentStep: 1,
      formData: { ...defaultServiceFormData },
    })
  })

  afterEach(() => {
    invalidateSpy.mockRestore()
    cleanup()
  })

  it('prevents step advancement when current step has validation errors', async () => {
    await render(<NewServiceListingScreen />)

    const nextBtn = screen.getByText('متابعة الخطوة التالية')
    await act(async () => {
      fireEvent.press(nextBtn)
    })

    // Current step stays at 1 because fields are missing
    expect(useServiceWizardStore.getState().currentStep).toBe(1)
    expect(screen.getByTestId('error-service-type').props.children).toBe('اختر نوع الخدمة')
  })

  it('advances to Step 2 when Step 1 is valid', async () => {
    useServiceWizardStore.setState({
      currentStep: 1,
      formData: {
        ...defaultServiceFormData,
        serviceType: 'MAINTENANCE',
        providerType: 'WORKSHOP',
        providerName: 'كراج السرعة',
      },
    })

    await render(<NewServiceListingScreen />)

    const nextBtn = screen.getByText('متابعة الخطوة التالية')
    await act(async () => {
      fireEvent.press(nextBtn)
    })

    expect(useServiceWizardStore.getState().currentStep).toBe(2)
  })

  it('exits silently on empty Step 1 and triggers unified exit decision toast when Step 1 has data', async () => {
    useServiceWizardStore.setState({
      currentStep: 1,
      formData: { ...defaultServiceFormData },
    })

    const { unmount } = await render(<NewServiceListingScreen />)

    const backBtnEmpty = screen.getByLabelText('رجوع')
    await act(async () => {
      fireEvent.press(backBtnEmpty)
    })

    expect(toastService.confirm).not.toHaveBeenCalled()
    expect(router.back).toHaveBeenCalledTimes(1)
    await unmount()

    jest.clearAllMocks()
    useServiceWizardStore.setState({
      currentStep: 1,
      formData: {
        ...defaultServiceFormData,
        providerName: 'كراج السرعة',
      },
    })

    await render(<NewServiceListingScreen />)

    const backBtnWithData = screen.getByLabelText('رجوع')
    await act(async () => {
      fireEvent.press(backBtnWithData)
    })

    expect(toastService.confirm).toHaveBeenCalledWith(expect.objectContaining({
      title: 'الخروج',
      message: expect.stringContaining('هل تريد الخروج؟'),
      onConfirm: expect.any(Function),
      confirmLabel: 'خروج',
      cancelLabel: 'متابعة الإعلان',
    }))
    expect(router.back).toHaveBeenCalledTimes(1)
  })

  it('submits valid payload sending empty workingDays and omitted hours when schedule is unspecified', async () => {
    useServiceWizardStore.setState({
      currentStep: 6,
      formData: {
        ...defaultServiceFormData,
        serviceType: 'MAINTENANCE',
        providerType: 'WORKSHOP',
        providerName: 'كراج السرعة',
        images: [{ uri: 'https://cdn.example.com/img.jpg' }],
        title: 'صيانة شاملة للسيارات',
        description: 'فحص كمبيوتر وتغيير زيوت مع ضمان شهرين كاملين',
        specializations: ['تغيير زيت وفلاتر'],
        priceFrom: 30,
        priceTo: null,
        governorateId: 1,
        wilayaId: 101,
        workingDays: [], // Empty -> must NOT auto-fill; sent as empty array
        workingHoursOpen: '',
        workingHoursClose: '',
      },
    })

    await render(<NewServiceListingScreen />)

    const publishBtn = screen.getByText('نشر الإعلان الآن')
    await act(async () => {
      fireEvent.press(publishBtn)
    })

    expect(servicesApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'صيانة شاملة للسيارات',
        serviceType: 'MAINTENANCE',
        providerType: 'WORKSHOP',
        providerName: 'كراج السرعة',
        priceFrom: 30,
        governorateId: 1,
        wilayaId: 101,
        workingDays: [],
        workingHoursOpen: undefined,
        workingHoursClose: undefined,
      })
    )
    expect(invalidateSpy).toHaveBeenCalledWith(mockQueryClient, 'srv-123')
  })

  it('submits valid payload preserving chosen workingDays and hours when user specifies schedule', async () => {
    useServiceWizardStore.setState({
      currentStep: 6,
      formData: {
        ...defaultServiceFormData,
        serviceType: 'MAINTENANCE',
        providerType: 'WORKSHOP',
        providerName: 'كراج السرعة',
        images: [{ uri: 'https://cdn.example.com/img.jpg' }],
        title: 'صيانة شاملة للسيارات',
        description: 'فحص كمبيوتر وتغيير زيوت مع ضمان شهرين كاملين',
        specializations: ['تغيير زيت وفلاتر'],
        priceFrom: 30,
        priceTo: null,
        governorateId: 1,
        wilayaId: 101,
        workingDays: ['السبت', 'الأحد'],
        workingHoursOpen: '08:00',
        workingHoursClose: '17:00',
      },
    })

    await render(<NewServiceListingScreen />)

    const publishBtn = screen.getByText('نشر الإعلان الآن')
    await act(async () => {
      fireEvent.press(publishBtn)
    })

    expect(servicesApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'صيانة شاملة للسيارات',
        workingDays: ['السبت', 'الأحد'],
        workingHoursOpen: '08:00',
        workingHoursClose: '17:00',
      })
    )
  })

  it('submits valid payload preserving workingHours when days are empty (hours-only schedule, D-233)', async () => {
    useServiceWizardStore.setState({
      currentStep: 6,
      formData: {
        ...defaultServiceFormData,
        serviceType: 'MAINTENANCE',
        providerType: 'WORKSHOP',
        providerName: 'كراج السرعة',
        images: [{ uri: 'https://cdn.example.com/img.jpg' }],
        title: 'صيانة شاملة للسيارات',
        description: 'فحص كمبيوتر وتغيير زيوت مع ضمان شهرين كاملين',
        specializations: ['تغيير زيت وفلاتر'],
        priceFrom: 30,
        priceTo: null,
        governorateId: 1,
        wilayaId: 101,
        workingDays: [], // Empty days
        workingHoursOpen: '08:00',
        workingHoursClose: '17:00',
      },
    })

    await render(<NewServiceListingScreen />)

    const publishBtn = screen.getByText('نشر الإعلان الآن')
    await act(async () => {
      fireEvent.press(publishBtn)
    })

    expect(servicesApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'صيانة شاملة للسيارات',
        workingDays: [],
        workingHoursOpen: '08:00',
        workingHoursClose: '17:00',
      })
    )
  })

  it('submits update payload sending empty workingDays and null hours when schedule is cleared in edit mode (D-233)', async () => {
    useServiceWizardStore.setState({
      currentStep: 6,
      formData: {
        ...defaultServiceFormData,
        editMode: true,
        editListingId: 'srv-123',
        serviceType: 'MAINTENANCE',
        providerType: 'WORKSHOP',
        providerName: 'كراج السرعة',
        images: [],
        existingImages: [{ id: 'img-1', url: 'https://cdn.example.com/img.jpg' }],
        title: 'صيانة شاملة للسيارات',
        description: 'فحص كمبيوتر وتغيير زيوت مع ضمان شهرين كاملين',
        specializations: ['تغيير زيت وفلاتر'],
        priceFrom: 30,
        priceTo: null,
        governorateId: 1,
        wilayaId: 101,
        workingDays: [], // Cleared
        workingHoursOpen: '', // Cleared
        workingHoursClose: '', // Cleared
      },
    })

    await render(<NewServiceListingScreen />)

    const saveBtn = screen.getByText('حفظ التعديلات')
    await act(async () => {
      fireEvent.press(saveBtn)
    })

    expect(servicesApi.update).toHaveBeenCalledWith(
      'srv-123',
      expect.objectContaining({
        title: 'صيانة شاملة للسيارات',
        workingDays: [],
        workingHoursOpen: null,
        workingHoursClose: null,
      })
    )
  })

  it('submits update payload preserving chosen hours in edit mode when days are unspecified (D-233)', async () => {
    useServiceWizardStore.setState({
      currentStep: 6,
      formData: {
        ...defaultServiceFormData,
        editMode: true,
        editListingId: 'srv-123',
        serviceType: 'MAINTENANCE',
        providerType: 'WORKSHOP',
        providerName: 'كراج السرعة',
        images: [],
        existingImages: [{ id: 'img-1', url: 'https://cdn.example.com/img.jpg' }],
        title: 'صيانة شاملة للسيارات',
        description: 'فحص كمبيوتر وتغيير زيوت مع ضمان شهرين كاملين',
        specializations: ['تغيير زيت وفلاتر'],
        priceFrom: 30,
        priceTo: null,
        governorateId: 1,
        wilayaId: 101,
        workingDays: [], // Unspecified
        workingHoursOpen: '09:00',
        workingHoursClose: '18:00',
      },
    })

    await render(<NewServiceListingScreen />)

    const saveBtn = screen.getByText('حفظ التعديلات')
    await act(async () => {
      fireEvent.press(saveBtn)
    })

    expect(servicesApi.update).toHaveBeenCalledWith(
      'srv-123',
      expect.objectContaining({
        title: 'صيانة شاملة للسيارات',
        workingDays: [],
        workingHoursOpen: '09:00',
        workingHoursClose: '18:00',
      })
    )
    expect(invalidateSpy).toHaveBeenCalledWith(mockQueryClient, 'srv-123')
  })
})
