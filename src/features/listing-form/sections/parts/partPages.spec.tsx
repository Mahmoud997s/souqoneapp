import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import * as ImagePicker from 'expo-image-picker'
import { useLocalSearchParams } from 'expo-router'
import { carsApi } from '../../../../api/cars'
import { partsApi } from '../../../../api/parts'
import { uploadsApi } from '../../../../api/uploads'
import { useAuthStore } from '../../../../store/authStore'
import { usePartWizardStore } from '../../../../store/partWizardStore'
import { toastService } from '../../../../store/toastStore'
import { choosePhotoSource } from '../../../../__tests__/helpers/choosePhotoSource'
import { makeAuthUser } from '../../../../__tests__/helpers/typedFixtures'
import { PartAddPage, PartDraftPage, PartEditPage } from './pages'

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-image', () => ({ Image: 'Image' }))
jest.mock('expo-file-system', () => ({ File: jest.fn((uri: string) => ({ exists: !uri.includes('lost') })) }))
jest.mock('expo-image-picker', () => ({ MediaTypeOptions: { Images: 'Images' }, launchImageLibraryAsync: jest.fn() }))
jest.mock('../../../../utils/requestPermission', () => ({
  requestPermission: jest.fn().mockResolvedValue({ granted: true }),
  mediaLibraryAdapter: {},
}))
jest.mock('../../../../components/ui/MapLocationPicker', () => ({ MapLocationPicker: () => null }))
jest.mock('../../../../hooks/useProfilePhoneGuard', () => ({ useProfilePhoneGuard: () => ({ hasPhone: true }) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('expo-router', () => require('../../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock({}))
jest.mock('../../../../api/uploads', () => ({ uploadsApi: { single: jest.fn() } }))
jest.mock('../../../../api/parts', () => ({ partsApi: { getById: jest.fn(), create: jest.fn(), update: jest.fn() } }))
jest.mock('../../../../api/cars', () => ({ carsApi: { getBrands: jest.fn(), getModels: jest.fn() } }))
jest.mock('../../../../utils/fileUploadHelper', () => ({
  buildUploadFilePayload: jest.fn(() => ({ uri: 'file:///part.jpg', name: 'part.jpg', type: 'image/jpeg' })),
}))

const published = {
  id: 'part-1',
  version: 4,
  dealType: 'SALE',
  partCategory: 'BRAKES',
  condition: 'NEW',
  isOriginal: true,
  title: 'ديسك فرامل أمامي',
  description: 'قطعة جديدة بالكرتون، ما تركبت',
  price: '38',
  governorateId: 1,
  wilayaId: 2,
  images: [{ id: 'img-1', url: 'https://files/a.jpg' }],
}

const written = {
  dealType: 'SALE' as const,
  partCategory: 'BRAKES' as const,
  condition: 'NEW' as const,
  isOriginal: 'true' as const,
  title: 'ديسك فرامل أمامي',
  description: 'قطعة جديدة بالكرتون، ما تركبت',
  price: '38',
  governorateId: 1,
  wilayaId: 2,
  images: [{ uri: 'file:///part.jpg' }],
}

const show = (page: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{page}</QueryClientProvider>)

const press = async (testID: string) => {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID))
  })
}

const write = async (testID: string, text: string) => {
  await act(async () => {
    fireEvent.changeText(screen.getByTestId(testID), text)
  })
}

async function standOn(step: number, form: object = written) {
  usePartWizardStore.getState().updateFields(form)
  usePartWizardStore.getState().setStep(step)
  await show(<PartAddPage />)
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(toastService, 'show').mockImplementation(() => '')
  usePartWizardStore.getState().resetForm()
  useAuthStore.setState({ user: makeAuthUser({ id: 'u1' }), isLoggedIn: true })
  jest.mocked(uploadsApi.single).mockResolvedValue({ data: { url: 'https://files/new.jpg' } } as never)
  jest.mocked(partsApi.create).mockResolvedValue({ data: { id: 'part-9' } } as never)
  jest.mocked(partsApi.update).mockResolvedValue({ data: {} } as never)
  jest.mocked(partsApi.getById).mockResolvedValue({ data: published } as never)
  jest.mocked(carsApi.getBrands).mockResolvedValue([{ id: 'b1', name: 'Toyota', nameAr: 'تويوتا', slug: 'toyota' }] as never)
  jest.mocked(carsApi.getModels).mockResolvedValue([{ id: 'm1', name: 'Camry', nameAr: 'كامري' }] as never)
})

afterEach(async () => {
  await cleanup()
})

describe('adding a part', () => {
  it('publishes in one request with its photos, and offers another', async () => {
    await standOn(6)
    await press('wizard-next-btn')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(partsApi.create).toHaveBeenCalledWith(
      // The id is the one the device's random source gave this send.
      expect.objectContaining({ images: ['https://files/new.jpg'], price: 38, operationId: 'c2b3e8a4-5678-4abc-9def-0123456789ab' }),
    )
    expect(usePartWizardStore.getState().formData.title).toBe('')
    await press('publish-success-secondary-btn')
    expect(screen.getByTestId('choice-dealType-WANTED')).toBeTruthy()
  })

  it('keeps the draft and sends nothing when a photo cannot be uploaded', async () => {
    jest.mocked(uploadsApi.single).mockRejectedValue(new Error('offline'))
    await standOn(6)

    await press('wizard-next-btn')

    expect(partsApi.create).not.toHaveBeenCalled()
    expect(usePartWizardStore.getState().formData.title).toBe(written.title)
  })

  it('names the photo the phone no longer holds', async () => {
    jest.mocked(uploadsApi.single).mockRejectedValue(new Error('the file could not be read'))
    await standOn(6, { ...written, images: [{ uri: 'file:///lost.jpg' }] })

    await press('wizard-next-btn')

    await waitFor(() =>
      expect(toastService.show).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'الصورة رقم 1 ما عادت موجودة على جهازك، احذفها وأضفها من جديد' }),
      ),
    )
  })

  it('says the daily publishing limit was reached', async () => {
    jest.mocked(partsApi.create).mockRejectedValue({
      response: { status: 429, data: { code: 'PUBLISH_RATE_LIMIT_DAILY_REACHED' } },
    })
    await standOn(6)

    await press('wizard-next-btn')

    await waitFor(() =>
      expect(toastService.show).toHaveBeenCalledWith(expect.objectContaining({ title: 'وصلت للحد اليومي للنشر، جرّب غداً.' })),
    )
  })

  it('asks for the warranty length only once a warranty is offered', async () => {
    await standOn(3)
    expect(screen.queryByTestId('choice-warrantyDuration-ONE_YEAR')).toBeNull()

    await press('switch-hasWarranty')
    await press('wizard-next-btn')

    expect(screen.getByTestId('field-error-warrantyDuration')).toBeTruthy()
    expect(usePartWizardStore.getState().currentStep).toBe(3)
  })

  it('offers the keyboard’s next key on a line of text, and keeps return for the long one', async () => {
    await standOn(3)

    expect(screen.getByTestId('input-title').props.returnKeyType).toBe('next')
    expect(screen.getByTestId('input-description').props.returnKeyType).toBeUndefined()
  })

  it('takes the years it fits from the whole list', async () => {
    await standOn(4)

    await press('pick-yearFrom')
    await press('option-2020')

    expect(usePartWizardStore.getState().formData.yearFrom).toBe('2020')
  })

  it('takes a price typed in Arabic digits', async () => {
    await standOn(5)

    await write('input-price', '٤٥')

    expect(usePartWizardStore.getState().formData.price).toBe('45')
  })

  it('shows the saved draft by its title', async () => {
    usePartWizardStore.getState().updateFields(written)

    await show(<PartDraftPage />)

    expect(screen.getByText(written.title)).toBeTruthy()
  })
})

describe('what a part fits', () => {
  const car = { ...written, compatibleVehicleTypes: ['CAR' as const] }

  it('chooses brands, then their models, and takes a model of its own', async () => {
    await standOn(4, car)
    await waitFor(() =>
      expect(screen.getByTestId('pick-makes').props.accessibilityState).toEqual(expect.objectContaining({ disabled: false })),
    )

    await press('pick-makes')
    await press('option-Toyota')
    await press('catalog-done')
    await waitFor(() => expect(carsApi.getModels).toHaveBeenCalledWith('b1'))
    await press('pick-models')
    await press('option-Camry')
    await write('input-compatibleModels-own', 'Corona')
    await press('add-compatibleModels')
    // A model written by hand is listed with the rest, and a second press takes it out.
    await press('option-Camry')
    await press('option-Camry')
    await press('catalog-done')

    expect(usePartWizardStore.getState().formData).toMatchObject({
      compatibleMakes: ['Toyota'],
      compatibleModels: ['Corona', 'Camry'],
    })
  })

  it('says when one brand\'s models could not be read, and reads only that brand again', async () => {
    jest.mocked(carsApi.getBrands).mockResolvedValue([
      { id: 'b1', name: 'Toyota', nameAr: 'تويوتا', slug: 'toyota' },
      { id: 'b2', name: 'Nissan', nameAr: 'نيسان', slug: 'nissan' },
    ] as never)
    let isDown = true
    jest.mocked(carsApi.getModels).mockImplementation(async (brandId) => {
      if (brandId === 'b2' && isDown) throw new Error('down')
      return [{ id: `m-${brandId}`, name: brandId === 'b1' ? 'Camry' : 'Sunny' }] as never
    })
    await standOn(4, { ...car, compatibleMakes: ['Toyota', 'Nissan'] })
    // Both brands have answered, one of them badly, before the list is opened.
    await waitFor(() => expect(carsApi.getModels).toHaveBeenCalledTimes(2))
    await waitFor(() =>
      expect(screen.getByTestId('pick-models').props.accessibilityState).toEqual(expect.objectContaining({ disabled: false })),
    )
    await press('pick-models')

    expect(await screen.findByTestId('catalog-retry')).toBeTruthy()
    expect(screen.getByTestId('option-Camry')).toBeTruthy()
    expect(screen.queryByTestId('option-Sunny')).toBeNull()

    isDown = false
    await press('catalog-retry')

    expect(await screen.findByTestId('option-Sunny')).toBeTruthy()
    expect(screen.queryByTestId('catalog-retry')).toBeNull()
    expect(jest.mocked(carsApi.getModels).mock.calls.map(([brandId]) => brandId).sort()).toEqual(['b1', 'b2', 'b2'])
  })

  it('takes every brand at once, without models', async () => {
    await standOn(4, { ...car, compatibleMakes: ['Toyota'], compatibleModels: ['Camry'] })

    await press('switch-allMakes')

    expect(usePartWizardStore.getState().formData).toMatchObject({ compatibleMakes: ['all'], compatibleModels: [] })
    expect(screen.queryByTestId('pick-makes')).toBeNull()
  })

  it('drops the brands and models with the cars', async () => {
    await standOn(4, { ...car, compatibleMakes: ['Toyota'], compatibleModels: ['Camry'] })

    await press('choice-compatibleVehicleTypes-CAR')

    expect(usePartWizardStore.getState().formData).toMatchObject({
      compatibleVehicleTypes: [],
      compatibleMakes: [],
      compatibleModels: [],
    })
  })
})

describe('editing a part', () => {
  it('saves one changed section with the version it opened', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'part-1' })
    await show(<PartEditPage />)
    await screen.findByTestId('edit-section-5')

    await press('edit-section-5')
    await write('input-price', '30')
    await press('edit-section-done')
    await press('edit-save')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(partsApi.update).toHaveBeenCalledWith('part-1', expect.objectContaining({ price: 30, version: 4 }))
    expect(jest.mocked(partsApi.update).mock.calls[0][1]).not.toHaveProperty('images')
  })

  it('sends a newly added photo first once it is made the cover', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'part-1' })
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///added.jpg' }],
    } as ImagePicker.ImagePickerResult)
    await show(<PartEditPage />)
    await screen.findByTestId('edit-section-2')

    await press('edit-section-2')
    await press('add-photos')
    await choosePhotoSource('library')
    await press('thumb-1')
    await press('make-cover')
    await press('edit-section-done')
    await press('edit-save')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(partsApi.update).toHaveBeenCalledWith(
      'part-1',
      expect.objectContaining({ images: ['https://files/new.jpg', 'https://files/a.jpg'] }),
    )
  })
})
