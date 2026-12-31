import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as ImagePicker from 'expo-image-picker'
import { router, useLocalSearchParams } from 'expo-router'
import { equipmentApi } from '../../../../api/equipment'
import { uploadsApi } from '../../../../api/uploads'
import { useAuthStore } from '../../../../store/authStore'
import { useEquipmentWizardStore } from '../../../../store/equipmentWizardStore'
import { useToastStore } from '../../../../store/toastStore'
import { choosePhotoSource } from '../../../../__tests__/helpers/choosePhotoSource'
import { makeAuthUser, makeEquipmentDetail } from '../../../../__tests__/helpers/typedFixtures'
import { EquipmentAddPage, EquipmentDraftPage, EquipmentEditPage } from './pages'

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-image', () => ({ Image: 'Image' }))
jest.mock('expo-image-picker', () => ({
  MediaTypeOptions: { Images: 'Images' },
  getMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: false, canAskAgain: true }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: false, canAskAgain: false }),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: false, canAskAgain: false }),
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
}))
jest.mock('../../../../components/ui/MapLocationPicker', () => ({ MapLocationPicker: () => null }))
jest.mock('../../../../hooks/useProfilePhoneGuard', () => ({ useProfilePhoneGuard: () => ({ hasPhone: true }) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('expo-router', () => require('../../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock({}))
jest.mock('../../../../api/uploads', () => ({ uploadsApi: { single: jest.fn() } }))
jest.mock('../../../../api/equipment', () => ({
  equipmentApi: { getById: jest.fn(), create: jest.fn(), update: jest.fn() },
}))
jest.mock('../../../../utils/fileUploadHelper', () => ({
  buildUploadFilePayload: jest.fn(() => ({ uri: 'file:///eq.jpg', name: 'eq.jpg', type: 'image/jpeg' })),
}))

const published = makeEquipmentDetail({
  id: 'eq-1',
  version: 4,
  title: 'حفار كوماتسو PC200',
  description: 'صيانة دورية وجاهز للعمل فوراً',
  make: 'Komatsu',
  model: 'PC200-8',
  year: 2018,
  condition: 'USED',
  price: 18500,
  governorateId: 1,
  wilayaId: 2,
  images: [{ id: 'img-1', url: 'https://files/a.jpg', isPrimary: true, order: 0 }],
})

const written = {
  dealType: 'SALE' as const,
  equipmentType: 'EXCAVATOR' as const,
  title: 'حفار كوماتسو PC200',
  description: 'صيانة دورية وجاهز للعمل فوراً',
  make: 'Komatsu',
  model: 'PC200-8',
  year: '2018',
  condition: 'USED',
  price: '18500',
  governorateId: 1,
  wilayaId: 2,
  images: [{ uri: 'file:///eq.jpg' }],
}

const show = (page: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{page}</QueryClientProvider>)

async function openEdit() {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'eq-1' })
  await show(<EquipmentEditPage />)
}

const press = async (testID: string) => {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID))
  })
}

async function standOn(step: number, form: object = written) {
  useEquipmentWizardStore.getState().updateFields(form)
  useEquipmentWizardStore.getState().setStep(step)
  await show(<EquipmentAddPage />)
}

beforeEach(() => {
  jest.clearAllMocks()
  // A refused permission leaves its question up, over whatever opens next.
  useToastStore.setState({ activeDecision: null })
  useEquipmentWizardStore.getState().resetForm()
  useAuthStore.setState({ user: makeAuthUser({ id: 'u1' }), isLoggedIn: true })
  jest.mocked(uploadsApi.single).mockResolvedValue({ data: { url: 'https://files/new.jpg' } } as never)
  jest.mocked(equipmentApi.create).mockResolvedValue({ data: { id: 'eq-9' } } as never)
  jest.mocked(equipmentApi.update).mockResolvedValue({ data: {} } as never)
  jest.mocked(equipmentApi.getById).mockResolvedValue({ data: published } as never)
})

afterEach(async () => {
  await cleanup()
})

describe('adding equipment', () => {
  it('publishes in one request, clears the draft and opens the new ad', async () => {
    await standOn(5)
    await press('wizard-next-btn')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(equipmentApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ images: ['https://files/new.jpg'], price: 18500, operationId: 'c2b3e8a4-5678-4abc-9def-0123456789ab' }),
    )
    expect(useEquipmentWizardStore.getState().formData.title).toBe('')
    await press('publish-success-primary-btn')
    expect(router.replace).toHaveBeenCalledWith('/equipment/eq-9')
  })

  it('opens the name field when the maker is not listed', async () => {
    await standOn(3)

    await press('choice-make-أخرى')

    expect(screen.getByTestId('input-make')).toBeTruthy()
    expect(useEquipmentWizardStore.getState().formData).toMatchObject({ isOtherMake: true, make: '' })
  })

  it.each([
    ['library', ImagePicker.requestMediaLibraryPermissionsAsync, ImagePicker.launchImageLibraryAsync],
    ['camera', ImagePicker.requestCameraPermissionsAsync, ImagePicker.launchCameraAsync],
  ] as const)('does not open the %s when access to it is refused', async (source, ask, launch) => {
    await standOn(2, { ...written, images: [] })

    await press('upload-action-box')
    await choosePhotoSource(source)

    expect(ask).toHaveBeenCalled()
    expect(launch).not.toHaveBeenCalled()
  })

  it('marks only the upper budget of a wanted ad as required, as the design does', async () => {
    await standOn(4, { ...written, dealType: 'WANTED' })

    expect(screen.getByText('إلى *')).toBeTruthy()
    expect(screen.getByText('من (اختياري)')).toBeTruthy()
    expect(screen.queryByText('اختياري')).toBeNull()
  })

  it('marks neither rent price, since either one will do', async () => {
    await standOn(4, { ...written, dealType: 'RENTAL' })

    expect(screen.getByText('الأجر اليومي')).toBeTruthy()
    expect(screen.getByText('الأجر الشهري')).toBeTruthy()
  })

  it('shows the saved draft by its title', async () => {
    useEquipmentWizardStore.getState().updateFields(written)

    await show(<EquipmentDraftPage />)

    expect(screen.getByText(written.title)).toBeTruthy()
  })
})

describe('editing equipment', () => {
  it('saves one changed section with the version it opened', async () => {
    await openEdit()
    await screen.findByTestId('edit-section-4')

    await press('edit-section-4')
    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-price'), '17000')
    })
    await press('edit-section-done')
    await press('edit-save')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(equipmentApi.update).toHaveBeenCalledWith('eq-1', expect.objectContaining({ price: 17000, version: 4 }))
    expect(jest.mocked(equipmentApi.update).mock.calls[0][1]).not.toHaveProperty('images')
  })

  it('keeps the deal type of rented equipment', async () => {
    jest.mocked(equipmentApi.getById).mockResolvedValue({ data: { ...published, dealType: 'RENTAL', status: 'RENTED' } } as never)
    await openEdit()
    await screen.findByTestId('edit-section-1')

    await press('edit-section-1')

    expect(screen.getByText('الإعلان مؤجر الآن. أعد إتاحته للإيجار أولاً لتغيير نوعه')).toBeTruthy()
    expect(screen.queryByTestId('choice-dealType-SALE')).toBeNull()
  })
})
