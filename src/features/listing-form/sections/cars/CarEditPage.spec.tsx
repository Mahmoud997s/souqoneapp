import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { listingsApi } from '../../../../api/listings'
import { useAuthStore } from '../../../../store/authStore'
import { useCarWizardStore } from '../../../../store/carWizardStore'
import { toastService } from '../../../../store/toastStore'
import { makeCarDetail, makeAuthUser } from '../../../../__tests__/helpers/typedFixtures'
import { CarEditPage } from './CarEditPage'
import { useCarEditStore } from './editStore'

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-image', () => ({ Image: 'Image' }))
jest.mock('../../../../components/ui/MapLocationPicker', () => ({ MapLocationPicker: () => null }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('expo-router', () => require('../../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock({}))
jest.mock('../../../../api/listings', () => ({ listingsApi: { getById: jest.fn(), update: jest.fn() } }))
jest.mock('../../../../api/cars', () => ({
  carsApi: {
    getBrands: jest.fn().mockResolvedValue([]),
    getModels: jest.fn().mockResolvedValue([]),
    getTrims: jest.fn().mockResolvedValue([]),
  },
}))

const published = makeCarDetail({
  id: 'car-1',
  version: 4,
  title: 'تويوتا كامري 2022',
  description: 'سيارة نظيفة جداً بدون حوادث',
  brandId: 'b1',
  carModelId: 'm1',
  make: 'تويوتا',
  model: 'كامري',
  year: 2022,
  mileage: 48000,
  fuelType: 'PETROL',
  transmission: 'AUTOMATIC',
  bodyType: 'SEDAN',
  driveType: 'FWD',
  exteriorColor: 'أبيض',
  governorateId: 1,
  wilayaId: 2,
  images: [{ id: 'img-1', url: 'https://files/a.jpg', isPrimary: true, order: 0 }],
})

async function open(listing = published, params: Record<string, string> = {}) {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: listing.id, ...params })
  jest.mocked(listingsApi.getById).mockResolvedValue({ data: listing } as never)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  await render(
    <QueryClientProvider client={client}>
      <CarEditPage />
    </QueryClientProvider>,
  )
}

const press = async (testID: string) => {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID))
  })
}

const type = async (testID: string, text: string) => {
  await act(async () => {
    fireEvent.changeText(screen.getByTestId(testID), text)
  })
}

const saveButton = () => screen.getByTestId('edit-save')

beforeEach(() => {
  jest.clearAllMocks()
  useCarWizardStore.getState().resetForm()
  useAuthStore.setState({ user: makeAuthUser({ id: 'u1' }), isLoggedIn: true })
  jest.mocked(listingsApi.update).mockResolvedValue({ data: {} } as never)
})

afterEach(async () => {
  await cleanup()
})

describe('editing a car', () => {
  it('shows the sections of the ad, with nothing to save yet', async () => {
    await open()

    expect(await screen.findByTestId('edit-section-4')).toBeTruthy()
    expect(screen.getByText('تويوتا، كامري، 2022، 48,000 كم')).toBeTruthy()
    expect(screen.getByText('ما في تعديلات')).toBeTruthy()
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true })
    expect(screen.queryByTestId('edit-revert')).toBeNull()
  })

  it('opens one section alone, marks it changed, and saves the ad in one request', async () => {
    await open()
    await screen.findByTestId('edit-section-4')

    await press('edit-section-4')
    expect(screen.queryByTestId('edit-section-1')).toBeNull()
    await type('input-price', '4200')
    await press('edit-section-done')

    expect(screen.getByText('معدّل')).toBeTruthy()
    await press('edit-save')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(listingsApi.update).toHaveBeenCalledWith('car-1', expect.objectContaining({ price: 4200, version: 4 }))
    expect(jest.mocked(listingsApi.update).mock.calls[0][1]).not.toHaveProperty('images')
    expect(screen.getByText('انحفظت التعديلات')).toBeTruthy()
  })

  it('keeps a section open while something in it is wrong', async () => {
    await open()
    await screen.findByTestId('edit-section-1')

    await press('edit-section-1')
    await type('input-title', '')
    await press('edit-section-done')

    expect(screen.getByText('يجب أن يكون العنوان 5 أحرف على الأقل')).toBeTruthy()
    expect(screen.queryByTestId('edit-section-1')).toBeNull()
  })

  it('leaves a section with something wrong in it by going back, and says what on save', async () => {
    await open()
    await screen.findByTestId('edit-section-1')

    await press('edit-section-1')
    await type('input-title', '')
    await press('edit-section-done')
    await press('form-back')

    expect(screen.getByTestId('edit-section-1')).toBeTruthy()
    await press('edit-save')
    expect(screen.getByText('يجب أن يكون العنوان 5 أحرف على الأقل')).toBeTruthy()
    expect(listingsApi.update).not.toHaveBeenCalled()
  })

  it('sends zero for a wanted ad whose budget was emptied, so the old one is not kept', async () => {
    await open({ ...published, dealType: 'WANTED', price: '3000', isPriceNegotiable: true })
    await screen.findByTestId('edit-section-4')

    await press('edit-section-4')
    await type('input-price', '')
    await press('edit-section-done')
    await press('edit-save')

    await waitFor(() => expect(listingsApi.update).toHaveBeenCalled())
    expect(jest.mocked(listingsApi.update).mock.calls[0][1]).toMatchObject({ price: 0 })
  })

  it('goes back to the ad as it opened once "undo" is confirmed', async () => {
    const confirm = jest.spyOn(toastService, 'confirm').mockImplementation(({ onConfirm }) => onConfirm())
    await open()
    await screen.findByTestId('edit-section-1')
    await press('edit-section-1')
    await type('input-title', 'عنوان ثاني للإعلان')
    await press('edit-section-done')

    await press('edit-revert')

    expect(confirm).toHaveBeenCalled()
    expect(useCarEditStore.getState().form.title).toBe('تويوتا كامري 2022')
    expect(screen.getByText('ما في تعديلات')).toBeTruthy()
    confirm.mockRestore()
  })

  it('shows the ad as browsing will, from the button under the sections', async () => {
    await open()
    await screen.findByTestId('edit-preview')

    await press('edit-preview')

    expect(screen.getByTestId('ad-preview')).toBeTruthy()
  })

  it('opens straight on the photos when asked to', async () => {
    await open(published, { step: 'images' })

    expect(await screen.findByTestId('thumb-0')).toBeTruthy()
    expect(screen.queryByTestId('edit-section-1')).toBeNull()
  })

  it('refuses an ad of someone else', async () => {
    useAuthStore.setState({ user: makeAuthUser({ id: 'u2' }) })
    await open()

    expect(await screen.findByText('غير مصرح بالتعديل')).toBeTruthy()
    expect(screen.queryByTestId('edit-section-1')).toBeNull()
  })

  it('never touches the new ad being written, and forgets the edit on the way out', async () => {
    useCarWizardStore.getState().updateField('title', 'مسودة لم تُنشر')
    await open()
    await screen.findByTestId('edit-section-1')
    await press('edit-section-1')
    await type('input-title', 'عنوان ثاني للإعلان')

    await cleanup()

    expect(useCarWizardStore.getState().formData.title).toBe('مسودة لم تُنشر')
    expect(useCarEditStore.getState().listingId).toBe('')
  })
})
