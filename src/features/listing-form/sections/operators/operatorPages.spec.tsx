import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as ImagePicker from 'expo-image-picker'
import { ImageManipulator } from 'expo-image-manipulator'
import { router, useLocalSearchParams } from 'expo-router'
import { equipmentApi } from '../../../../api/equipment'
import { operatorAvailabilityLabel } from '../../../../constants/operators'
import { uploadsApi } from '../../../../api/uploads'
import { useAuthStore } from '../../../../store/authStore'
import { useOperatorWizardStore } from '../../../../store/operatorWizardStore'
import { makeAuthUser } from '../../../../__tests__/helpers/typedFixtures'
import { OperatorAddPage, OperatorEditPage } from './pages'

jest.mock('expo-file-system', () => jest.requireActual('../../../../__tests__/helpers/phoneFiles').expoFileSystem)
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-image', () => ({ Image: 'Image' }))
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: jest.fn(() => ({
      resize: jest.fn(),
      renderAsync: async () => ({ saveAsync: async () => ({ uri: 'file:///ready.jpg' }) }),
    })),
  },
}))
jest.mock('expo-image-picker', () => ({
  MediaTypeOptions: { Images: 'Images' },
  getMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  launchImageLibraryAsync: jest.fn(),
}))
jest.mock('../../../../components/ui/MapLocationPicker', () => ({ MapLocationPicker: () => null }))
jest.mock('../../../../hooks/useProfilePhoneGuard', () => ({ useProfilePhoneGuard: () => ({ hasPhone: true }) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('expo-router', () => require('../../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock({}))
jest.mock('../../../../api/uploads', () => ({ uploadsApi: { single: jest.fn() } }))
jest.mock('../../../../api/equipment', () => ({
  equipmentApi: { getMyOperators: jest.fn(), getOperatorById: jest.fn(), createOperator: jest.fn(), updateOperator: jest.fn() },
}))
jest.mock('../../../../utils/fileUploadHelper', () => ({
  buildUploadFilePayload: jest.fn(() => ({ uri: 'file:///op.jpg', name: 'op.jpg', type: 'image/jpeg' })),
}))

const published = {
  id: 'op-1',
  userId: 'u1',
  version: 4,
  operatorType: 'OPERATOR',
  title: 'مشغل حفار خبرة 8 سنوات',
  description: 'عملت في مشاريع طرق وحفر أساسات',
  experienceYears: 8,
  equipmentTypes: ['EXCAVATOR'],
  certifications: ['رخصة قيادة ثقيلة'],
  dailyRate: 30,
  isPriceNegotiable: true,
  governorateId: 1,
  wilayaId: 2,
  isAvailableForWork: true,
}

const written = {
  operatorType: 'OPERATOR',
  title: published.title,
  description: published.description,
  experienceYears: '8',
  equipmentTypes: ['EXCAVATOR'],
  images: [{ uri: 'file:///me.jpg', isPortrait: true }, { uri: 'file:///licence.jpg' }],
  dailyRate: '30',
  governorateId: 1,
  wilayaId: 2,
}

const show = (page: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{page}</QueryClientProvider>)

const press = async (testID: string) => {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID))
  })
}

async function standOn(step: number, form: object = written) {
  useOperatorWizardStore.getState().updateFields(form)
  useOperatorWizardStore.getState().setStep(step)
  await show(<OperatorAddPage />)
  await screen.findByTestId('wizard-next-btn')
}

async function openEdit() {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'op-1' })
  await show(<OperatorEditPage />)
}

const uploadAnswers = (url: string) => ({ data: { url } }) as never

beforeEach(() => {
  jest.clearAllMocks()
  useOperatorWizardStore.getState().resetForm()
  useAuthStore.setState({ user: makeAuthUser({ id: 'u1' }), isLoggedIn: true })
  jest.mocked(uploadsApi.single).mockResolvedValue(uploadAnswers('https://files/new.jpg'))
  jest.mocked(equipmentApi.getMyOperators).mockResolvedValue({ data: [] } as never)
  jest.mocked(equipmentApi.createOperator).mockResolvedValue({ data: { id: 'op-9' } } as never)
  jest.mocked(equipmentApi.updateOperator).mockResolvedValue({ data: {} } as never)
  jest.mocked(equipmentApi.getOperatorById).mockResolvedValue({ data: published } as never)
})

afterEach(async () => {
  await cleanup()
})

describe('adding a card', () => {
  it('prepares and uploads both pictures, publishes once and opens the card', async () => {
    // The account has a card once it is published, which must not take the success page away.
    jest.mocked(equipmentApi.getMyOperators).mockResolvedValueOnce({ data: [] } as never).mockResolvedValue({ data: [published] } as never)
    jest
      .mocked(uploadsApi.single)
      .mockResolvedValueOnce(uploadAnswers('https://files/me.jpg'))
      .mockResolvedValueOnce(uploadAnswers('https://files/licence.jpg'))
    await standOn(3)

    await press('wizard-next-btn')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(equipmentApi.createOperator).toHaveBeenCalledWith(
      expect.objectContaining({
        profileImageUrl: 'https://files/me.jpg',
        certifications: ['https://files/licence.jpg'],
        // The id the device's random source gave this send.
        operationId: 'c2b3e8a4-5678-4abc-9def-0123456789ab',
      }),
    )
    expect(jest.mocked(ImageManipulator.manipulate).mock.calls).toEqual([['file:///me.jpg'], ['file:///licence.jpg']])
    expect(useOperatorWizardStore.getState().formData.title).toBe('')
    await waitFor(() => expect(equipmentApi.getMyOperators).toHaveBeenCalledTimes(2))
    expect(router.replace).not.toHaveBeenCalled()
    await press('publish-success-primary-btn')
    expect(router.replace).toHaveBeenCalledWith('/equipment/operators/op-9')
  })

  it('keeps the picture that went up when another fails, and sends only that one again', async () => {
    jest
      .mocked(uploadsApi.single)
      .mockResolvedValueOnce(uploadAnswers('https://files/me.jpg'))
      .mockRejectedValueOnce(new Error('upload'))
    await standOn(3)

    await press('wizard-next-btn')

    await waitFor(() => expect(useOperatorWizardStore.getState().formData.images[0]).toHaveProperty('uploadedUrl'))
    expect(equipmentApi.createOperator).not.toHaveBeenCalled()
    await press('wizard-next-btn')
    await waitFor(() =>
      expect(equipmentApi.createOperator).toHaveBeenCalledWith(
        expect.objectContaining({ profileImageUrl: 'https://files/me.jpg', certifications: ['https://files/new.jpg'] }),
      ),
    )
    expect(uploadsApi.single).toHaveBeenCalledTimes(3)
  })

  it('takes whoever has a card to edit it', async () => {
    jest.mocked(equipmentApi.getMyOperators).mockResolvedValue({ data: [published] } as never)

    await show(<OperatorAddPage />)

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({ pathname: '/equipment/operators/edit/[id]', params: { id: 'op-1' } }),
    )
    expect(screen.queryByTestId('wizard-next-btn')).toBeNull()
  })

  it('offers no empty card while it cannot tell whether there is one, and asks again', async () => {
    jest.mocked(equipmentApi.getMyOperators).mockRejectedValueOnce(new Error('down'))

    await show(<OperatorAddPage />)

    expect(await screen.findByTestId('detail-state-error')).toBeTruthy()
    expect(screen.queryByTestId('wizard-next-btn')).toBeNull()
    await act(async () => {
      fireEvent.press(screen.getByText('إعادة المحاولة'))
    })
    expect(await screen.findByTestId('wizard-next-btn')).toBeTruthy()
  })

  it('adds and removes the owner picture', async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///me.jpg' }] } as never)
    await standOn(1, {})

    await press('portrait')
    expect(useOperatorWizardStore.getState().formData.images).toEqual([{ uri: 'file:///me.jpg', isPortrait: true }])

    await press('portrait')
    expect(useOperatorWizardStore.getState().formData.images).toEqual([])
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1)
  })

  it('takes a licence as a picture or as its name, and lets each be removed', async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///a.jpg' }] } as never)
    await standOn(2, { images: [{ uri: 'file:///me.jpg', isPortrait: true }] })

    await press('add-licence-photo')
    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-certifications-own'), 'رخصة ثقيلة')
    })
    await press('add-certifications')

    expect(useOperatorWizardStore.getState().formData).toMatchObject({
      certifications: ['رخصة ثقيلة'],
      images: [{ uri: 'file:///me.jpg', isPortrait: true }, { uri: 'file:///a.jpg' }],
    })
    await press('remove-licence-photo-0')
    await press('remove-licence-0')
    expect(useOperatorWizardStore.getState().formData).toMatchObject({
      certifications: [],
      images: [{ uri: 'file:///me.jpg', isPortrait: true }],
    })
  })

  it('offers a look at the card on the last step, beside the button that publishes it', async () => {
    await standOn(3)

    await press('add-preview')

    expect(screen.getByText('شكل بطاقتك')).toBeTruthy()
    expect(screen.getByText('انشر بطاقتي')).toBeTruthy()
  })

  it('removes a written specialty by its chip', async () => {
    await standOn(2, { specializations: ['حفر الخنادق'] })

    await press('choice-specializations-حفر الخنادق')

    expect(useOperatorWizardStore.getState().formData.specializations).toEqual([])
  })

  it('takes several machines', async () => {
    await standOn(2, {})

    await press('choice-equipmentTypes-EXCAVATOR')
    await press('choice-equipmentTypes-CRANE')
    await press('choice-equipmentTypes-EXCAVATOR')

    expect(useOperatorWizardStore.getState().formData.equipmentTypes).toEqual(['CRANE'])
  })
})

describe('editing a card', () => {
  it('shows it is loading before the card arrives', async () => {
    jest.mocked(equipmentApi.getOperatorById).mockReturnValue(new Promise(() => {}) as never)

    await openEdit()

    expect(screen.getByTestId('detail-state-loading')).toBeTruthy()
  })

  it('says whether the owner is free for work', async () => {
    jest.mocked(equipmentApi.getOperatorById).mockResolvedValue({ data: { ...published, isAvailableForWork: false } } as never)

    await openEdit()

    expect(await screen.findByText(operatorAvailabilityLabel(false))).toBeTruthy()
  })

  it('saves one changed section with the version it opened', async () => {
    await openEdit()
    await screen.findByTestId('edit-section-3')

    await press('edit-section-3')
    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-dailyRate'), '35')
    })
    await press('edit-section-done')
    await press('edit-save')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(equipmentApi.updateOperator).toHaveBeenCalledWith('op-1', expect.objectContaining({ dailyRate: 35, version: 4 }))
    expect(uploadsApi.single).not.toHaveBeenCalled()
  })
})
