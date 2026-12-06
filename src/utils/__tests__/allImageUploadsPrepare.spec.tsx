import React from 'react'
import { render, renderHook, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as ImagePicker from 'expo-image-picker'

import * as imageUploadModule from '../imageUpload'
import { uploadsApi } from '../../api/uploads'
import { busesApi } from '../../api/buses'
import { servicesApi } from '../../api/services'
import { uploadAndReconcileEquipmentImages } from '../equipment/equipmentWizardSubmitHelpers'
import { useOperatorFormLogic } from '../../hooks/useOperatorFormLogic'
import { OperatorRoleStep } from '../../components/operators/OperatorRoleStep'
import { DEFAULT_OPERATOR_WIZARD_DATA } from '../../store/operatorWizardStore'
import PostStep2Screen from '../../../app/post/step2'
import NewBusListingScreen from '../../../app/buses/new'
import NewServiceListingScreen from '../../../app/services/new'
import { usePostStore } from '../../store/postStore'
import { useBusWizardStore } from '../../store/busWizardStore'
import { useServiceWizardStore } from '../../store/serviceWizardStore'
import { requestPermission } from '../requestPermission'

jest.setTimeout(30000)

jest.mock('../../api/uploads', () => ({
  uploadsApi: {
    single: jest.fn(),
  },
}))

jest.mock('../../api/buses', () => ({
  busesApi: {
    create: jest.fn().mockResolvedValue({ data: { id: 'bus-1' } }),
    update: jest.fn().mockResolvedValue({ data: { id: 'bus-1' } }),
    addImages: jest.fn().mockResolvedValue({}),
  },
}))

jest.mock('../../api/services', () => ({
  servicesApi: {
    create: jest.fn().mockResolvedValue({ data: { id: 'srv-1' } }),
    update: jest.fn().mockResolvedValue({ data: { id: 'srv-1' } }),
  },
}))

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
  ImageManipulator: {
    manipulate: jest.fn((uri: string) => ({
      resize: jest.fn().mockReturnThis(),
      renderAsync: jest.fn().mockResolvedValue({
        saveAsync: jest.fn().mockResolvedValue({ uri: `${uri}.resized.jpg`, width: 1600, height: 1200 }),
      }),
    })),
  },
}))

jest.mock('expo-image-picker', () => ({
  MediaTypeOptions: { Images: 'Images' },
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  launchImageLibraryAsync: jest.fn(),
}))

jest.mock('../requestPermission', () => ({
  requestPermission: jest.fn().mockResolvedValue({ granted: true }),
  operatorAvatarPermissionAdapter: {},
  operatorCertPermissionAdapter: {},
}))

jest.mock('../../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn((opts?: { onConfirm?: () => void }) => opts?.onConfirm?.()),
  },
}))

jest.mock('../../store/dialogStore', () => ({
  dialogService: {
    alert: jest.fn(),
  },
}))

jest.mock('../../hooks/useProfilePhoneGuard', () => ({
  useProfilePhoneGuard: () => ({ hasPhone: true, checking: false }),
}))

jest.mock('../../hooks/useWizardExitGuard', () => ({
  useWizardExitGuard: () => ({ handleBack: jest.fn() }),
  useEditDirtyBaseline: jest.fn(),
}))

jest.mock('../../hooks/useWizardScrollToTop', () => ({
  useWizardScrollToTop: () => ({ current: null }),
}))

jest.mock('../../hooks/useBusValidation', () => ({
  validateStep: () => ({ isValid: true, errors: {} }),
}))

jest.mock('../../hooks/useServiceValidation', () => ({
  getServiceStepFields: () => [],
  mapServiceBackendErrors: () => null,
  validateStep: () => ({ isValid: true, errors: {} }),
}))

jest.mock('../services/serviceWizardSubmitHelpers', () => {
  const actual = jest.requireActual('../services/serviceWizardSubmitHelpers')
  return {
    ...actual,
    validateAllServiceStepsBeforeSubmit: () => ({ isValid: true }),
  }
})

jest.mock('expo-blur', () => ({
  BlurView: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}))

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 20, left: 0, right: 0 }),
}))

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
  Stack: { Screen: () => null },
}))

jest.mock('../../components/buses/wizard/BusStep6Review', () => ({
  BusStep6Review: () => null,
}))

jest.mock('../../components/services/wizard/ServiceStep6Review', () => ({
  ServiceStep6Review: () => null,
}))

describe('D-462q: prepareImageForUpload & bounded parallel uploads across all upload call sites', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    cleanup()
    ;(requestPermission as jest.Mock).mockResolvedValue({ granted: true })
    ;(ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    })
  })

  it('uploadAndReconcileEquipmentImages resizes local images, caps concurrency at 3, reports progress, and preserves order', async () => {
    const prepareSpy = jest.spyOn(imageUploadModule, 'prepareImageForUpload')
    let inFlight = 0
    let maxInFlight = 0
    let seq = 0
    const deferreds: Array<{ idx: number; resolve: (val: unknown) => void }> = []

    ;(uploadsApi.single as jest.Mock).mockImplementation(() => {
      const idx = seq++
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

    const progressEvents: Array<{ done: number; total: number }> = []
    const promise = uploadAndReconcileEquipmentImages(
      [
        'https://cdn.souqone.om/keep-inline.jpg',
        { uri: 'file:///eq1.png', width: 3000, height: 2000 },
        { uri: 'file:///eq2.png', width: 2400, height: 1800 },
        { uri: 'file:///eq3.png', width: 2000, height: 1600 },
        { uri: 'file:///eq4.png', width: 2200, height: 1400 },
      ],
      [{ url: 'https://cdn.souqone.om/existing-0.jpg' }],
      (p) => progressEvents.push(p)
    )

    await waitFor(() => {
      expect(deferreds.length).toBe(3)
    })
    expect(maxInFlight).toBe(3)

    // Resolve out of order to prove result ordering is preserved
    deferreds[2].resolve({ data: { url: 'https://cdn.souqone.om/eq3.jpg' } })
    deferreds[0].resolve({ data: { url: 'https://cdn.souqone.om/eq1.jpg' } })

    await waitFor(() => {
      expect(deferreds.length).toBe(4)
    })
    expect(maxInFlight).toBeLessThanOrEqual(3)

    deferreds[1].resolve({ data: { url: 'https://cdn.souqone.om/eq2.jpg' } })
    deferreds[3].resolve({ data: { url: 'https://cdn.souqone.om/eq4.jpg' } })

    const res = await promise
    expect(prepareSpy).toHaveBeenCalledTimes(4)
    expect(res.finalImageUrls).toEqual([
      'https://cdn.souqone.om/existing-0.jpg',
      'https://cdn.souqone.om/keep-inline.jpg',
      'https://cdn.souqone.om/eq1.jpg',
      'https://cdn.souqone.om/eq2.jpg',
      'https://cdn.souqone.om/eq3.jpg',
      'https://cdn.souqone.om/eq4.jpg',
    ])
    expect(res.newImageUrls).toEqual([
      'https://cdn.souqone.om/eq1.jpg',
      'https://cdn.souqone.om/eq2.jpg',
      'https://cdn.souqone.om/eq3.jpg',
      'https://cdn.souqone.om/eq4.jpg',
    ])
    expect(progressEvents[0]).toEqual({ done: 0, total: 4 })
    expect(progressEvents[progressEvents.length - 1]).toEqual({ done: 4, total: 4 })
    prepareSpy.mockRestore()
  })

  it('useOperatorFormLogic.pickCertificateImages calls prepareImageForUpload for each picked cert', async () => {
    const prepareSpy = jest.spyOn(imageUploadModule, 'prepareImageForUpload')
    const onUpdateCertifications = jest.fn()
    ;(ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'file:///cert1.png', width: 2400, height: 1600 },
        { uri: 'file:///cert2.png', width: 2000, height: 1200 },
      ],
    })
    ;(uploadsApi.single as jest.Mock)
      .mockResolvedValueOnce({ data: { url: 'https://cdn.souqone.om/cert1.jpg' } })
      .mockResolvedValueOnce({ data: { url: 'https://cdn.souqone.om/cert2.jpg' } })

    const { result } = await renderHook(() =>
      useOperatorFormLogic({
        certifications: [],
        equipmentTypes: [],
        onUpdateCertifications,
        onUpdateEquipmentTypes: jest.fn(),
      })
    )

    await act(async () => {
      await result.current.pickCertificateImages()
    })

    expect(prepareSpy).toHaveBeenCalledTimes(2)
    expect(uploadsApi.single).toHaveBeenCalledTimes(2)
    expect(onUpdateCertifications).toHaveBeenCalledWith([
      'https://cdn.souqone.om/cert1.jpg',
      'https://cdn.souqone.om/cert2.jpg',
    ])
    prepareSpy.mockRestore()
  })

  it('OperatorRoleStep prepares avatar via prepareImageForUpload before uploading', async () => {
    const prepareSpy = jest.spyOn(imageUploadModule, 'prepareImageForUpload')
    const onUpdateField = jest.fn()
    ;(ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///op-avatar.png', width: 2500, height: 2500 }],
    })
    ;(uploadsApi.single as jest.Mock).mockResolvedValueOnce({
      data: { url: 'https://cdn.souqone.om/op-avatar.jpg' },
    })

    await render(
      <OperatorRoleStep
        formData={DEFAULT_OPERATOR_WIZARD_DATA}
        errors={{}}
        onUpdateField={onUpdateField}
      />
    )

    await act(async () => {
      fireEvent.press(screen.getByText('تغيير الصورة الشخصية'))
    })

    await waitFor(() => {
      expect(prepareSpy).toHaveBeenCalledTimes(1)
      expect(onUpdateField).toHaveBeenCalledWith(
        'profileImageUrl',
        'https://cdn.souqone.om/op-avatar.jpg'
      )
    })
    prepareSpy.mockRestore()
  })

  it('PostStep2Screen prepares picked images and uploads with concurrency <= 3 preserving order', async () => {
    const prepareSpy = jest.spyOn(imageUploadModule, 'prepareImageForUpload')
    let inFlight = 0
    let maxInFlight = 0
    const deferreds: Array<{ resolve: (val: unknown) => void }> = []

    usePostStore.getState().reset('draft')
    usePostStore.getState().set({
      images: [],
      existingImages: [],
      removedImageIds: [],
      category: 'other',
    })
    ;(ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'file:///p1.png', width: 2000, height: 1500 },
        { uri: 'file:///p2.png', width: 2000, height: 1500 },
        { uri: 'file:///p3.png', width: 2000, height: 1500 },
        { uri: 'file:///p4.png', width: 2000, height: 1500 },
      ],
    })
    ;(uploadsApi.single as jest.Mock).mockImplementation(() => {
      inFlight += 1
      maxInFlight = Math.max(maxInFlight, inFlight)
      return new Promise((resolve) => {
        deferreds.push({
          resolve: (val: unknown) => {
            inFlight -= 1
            resolve(val)
          },
        })
      })
    })

    await render(<PostStep2Screen />)

    await act(async () => {
      fireEvent.press(screen.getByText('انقر هنا لإضافة الصور'))
    })

    await waitFor(() => {
      expect(deferreds.length).toBe(3)
    })
    expect(maxInFlight).toBe(3)

    deferreds[2].resolve({ data: { url: 'https://cdn.souqone.om/p3.jpg' } })
    deferreds[0].resolve({ data: { url: 'https://cdn.souqone.om/p1.jpg' } })
    await waitFor(() => {
      expect(deferreds.length).toBe(4)
    })
    deferreds[1].resolve({ data: { url: 'https://cdn.souqone.om/p2.jpg' } })
    deferreds[3].resolve({ data: { url: 'https://cdn.souqone.om/p4.jpg' } })

    await waitFor(() => {
      expect(usePostStore.getState().images).toEqual([
        'https://cdn.souqone.om/p1.jpg',
        'https://cdn.souqone.om/p2.jpg',
        'https://cdn.souqone.om/p3.jpg',
        'https://cdn.souqone.om/p4.jpg',
      ])
    })
    expect(prepareSpy).toHaveBeenCalledTimes(4)
    prepareSpy.mockRestore()
  })

  it('NewBusListingScreen uploads images in parallel (max 3), shows progress, and preserves URL order', async () => {
    const prepareSpy = jest.spyOn(imageUploadModule, 'prepareImageForUpload')
    let inFlight = 0
    let maxInFlight = 0
    const deferreds: Array<{ resolve: (val: unknown) => void }> = []

    ;(uploadsApi.single as jest.Mock).mockImplementation(() => {
      inFlight += 1
      maxInFlight = Math.max(maxInFlight, inFlight)
      return new Promise((resolve) => {
        deferreds.push({
          resolve: (val: unknown) => {
            inFlight -= 1
            resolve(val)
          },
        })
      })
    })

    useBusWizardStore.setState({
      currentStep: 6,
      editMode: false,
      data: {
        ...useBusWizardStore.getState().data,
        images: [
          'file:///bus1.png',
          'file:///bus2.png',
          'file:///bus3.png',
          'file:///bus4.png',
        ],
        existingImages: [],
      },
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } })
    await render(
      <QueryClientProvider client={qc}>
        <NewBusListingScreen />
      </QueryClientProvider>
    )

    fireEvent.press(screen.getByText('نشر الإعلان الآن'))

    await waitFor(() => {
      expect(deferreds.length).toBe(3)
      expect(screen.getByTestId('bus-upload-progress-text').props.children).toBe(
        'جاري رفع الصور 0 من 4'
      )
    })
    expect(maxInFlight).toBe(3)

    await act(async () => {
      deferreds[1].resolve({ data: { url: 'https://cdn.souqone.om/bus2.jpg' } })
    })
    await waitFor(() => {
      expect(deferreds.length).toBe(4)
      expect(screen.getByTestId('bus-upload-progress-text').props.children).toBe(
        'جاري رفع الصور 1 من 4'
      )
    })

    await act(async () => {
      deferreds[0].resolve({ data: { url: 'https://cdn.souqone.om/bus1.jpg' } })
      deferreds[2].resolve({ data: { url: 'https://cdn.souqone.om/bus3.jpg' } })
      deferreds[3].resolve({ data: { url: 'https://cdn.souqone.om/bus4.jpg' } })
    })

    await waitFor(() => {
      expect(busesApi.addImages).toHaveBeenCalledWith('bus-1', [
        'https://cdn.souqone.om/bus1.jpg',
        'https://cdn.souqone.om/bus2.jpg',
        'https://cdn.souqone.om/bus3.jpg',
        'https://cdn.souqone.om/bus4.jpg',
      ])
    })
    qc.clear()
    expect(prepareSpy).toHaveBeenCalledTimes(4)
    prepareSpy.mockRestore()
  })

  it('NewServiceListingScreen uploads images in parallel (max 3), shows progress, and preserves URL order', async () => {
    const prepareSpy = jest.spyOn(imageUploadModule, 'prepareImageForUpload')
    let inFlight = 0
    let maxInFlight = 0
    const deferreds: Array<{ resolve: (val: unknown) => void }> = []

    ;(uploadsApi.single as jest.Mock).mockImplementation(() => {
      inFlight += 1
      maxInFlight = Math.max(maxInFlight, inFlight)
      return new Promise((resolve) => {
        deferreds.push({
          resolve: (val: unknown) => {
            inFlight -= 1
            resolve(val)
          },
        })
      })
    })

    useServiceWizardStore.setState({
      currentStep: 6,
      formData: {
        ...useServiceWizardStore.getState().formData,
        editMode: false,
        images: [
          { uri: 'file:///srv1.png' },
          { uri: 'file:///srv2.png' },
          { uri: 'file:///srv3.png' },
          { uri: 'file:///srv4.png' },
        ],
        existingImages: [],
      },
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } })
    await render(
      <QueryClientProvider client={qc}>
        <NewServiceListingScreen />
      </QueryClientProvider>
    )

    fireEvent.press(screen.getByText('نشر الإعلان الآن'))

    await waitFor(() => {
      expect(deferreds.length).toBe(3)
      expect(screen.getByTestId('service-upload-progress-text').props.children).toBe(
        'جاري رفع الصور 0 من 4'
      )
    })
    expect(maxInFlight).toBe(3)

    await act(async () => {
      deferreds[0].resolve({ data: { url: 'https://cdn.souqone.om/srv1.jpg' } })
    })
    await waitFor(() => {
      expect(deferreds.length).toBe(4)
      expect(screen.getByTestId('service-upload-progress-text').props.children).toBe(
        'جاري رفع الصور 1 من 4'
      )
    })

    await act(async () => {
      deferreds[1].resolve({ data: { url: 'https://cdn.souqone.om/srv2.jpg' } })
      deferreds[2].resolve({ data: { url: 'https://cdn.souqone.om/srv3.jpg' } })
      deferreds[3].resolve({ data: { url: 'https://cdn.souqone.om/srv4.jpg' } })
    })

    await waitFor(() => {
      expect(servicesApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          images: [
            'https://cdn.souqone.om/srv1.jpg',
            'https://cdn.souqone.om/srv2.jpg',
            'https://cdn.souqone.om/srv3.jpg',
            'https://cdn.souqone.om/srv4.jpg',
          ],
        })
      )
    })
    qc.clear()
    expect(prepareSpy).toHaveBeenCalledTimes(4)
    prepareSpy.mockRestore()
  })
})
