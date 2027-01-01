import React from 'react'
import { BackHandler } from 'react-native'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { AxiosError } from 'axios'
import { busesApi } from '../../../../api/buses'
import { uploadsApi } from '../../../../api/uploads'
import { useAuthStore } from '../../../../store/authStore'
import { useBusWizardStore } from '../../../../store/busWizardStore'
import { makeAuthUser, makeBusDetail } from '../../../../__tests__/helpers/typedFixtures'
import { BusAddPage, BusDraftPage, BusEditPage } from './pages'

jest.mock('expo-file-system', () => jest.requireActual('../../../../__tests__/helpers/phoneFiles').expoFileSystem)
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-image', () => ({ Image: 'Image' }))
jest.mock('../../../../components/ui/MapLocationPicker', () => ({ MapLocationPicker: () => null }))
jest.mock('../../../../hooks/useProfilePhoneGuard', () => ({ useProfilePhoneGuard: () => ({ hasPhone: true }) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('expo-router', () => require('../../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock({}))
jest.mock('../../../../api/uploads', () => ({ uploadsApi: { single: jest.fn() } }))
jest.mock('../../../../api/buses', () => ({
  busesApi: {
    getById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    getManufacturers: jest.fn().mockResolvedValue([]),
    getModels: jest.fn().mockResolvedValue([]),
  },
}))
jest.mock('../../../../utils/fileUploadHelper', () => ({
  buildUploadFilePayload: jest.fn(() => ({ uri: 'file:///bus.jpg', name: 'bus.jpg', type: 'image/jpeg' })),
}))

const published = makeBusDetail({
  id: 'bus-1',
  version: 4,
  title: 'تويوتا كوستر 30 راكب',
  description: 'تكييف ممتاز وفحص دوري ساري',
  mileage: 120000,
  condition: 'USED',
  price: 9000,
  governorateId: 1,
  wilayaId: 2,
  images: [{ id: 'img-1', url: 'https://files/a.jpg', isPrimary: true, order: 0 }],
})

const written = {
  dealType: 'SALE',
  busType: 'COASTER',
  title: 'تويوتا كوستر 30 راكب',
  description: 'تكييف ممتاز وفحص دوري ساري',
  make: 'تويوتا',
  model: 'كوستر',
  year: '2020',
  capacity: '30',
  mileage: '120000',
  condition: 'USED',
  price: '9000',
  governorateId: 1,
  wilayaId: 2,
  images: [{ uri: 'file:///bus.jpg' }],
}

const show = (page: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{page}</QueryClientProvider>)

async function openEdit(id = 'bus-1', params: Record<string, string> = {}) {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id, ...params })
  await show(<BusEditPage />)
}

const press = async (testID: string) => {
  await act(async () => {
    fireEvent.press(screen.getByTestId(testID))
  })
}

/** Writes the draft and stands on its review. */
async function publish() {
  useBusWizardStore.getState().updateFields(written)
  useBusWizardStore.getState().setStep(6)
  await show(<BusAddPage />)
  await press('wizard-next-btn')
}

beforeEach(() => {
  jest.clearAllMocks()
  useBusWizardStore.getState().resetForm()
  useAuthStore.setState({ user: makeAuthUser({ id: 'u1' }), isLoggedIn: true })
  jest.mocked(uploadsApi.single).mockResolvedValue({ data: { url: 'https://files/new.jpg' } } as never)
  jest.mocked(busesApi.create).mockResolvedValue({ data: { id: 'bus-9' } } as never)
  jest.mocked(busesApi.update).mockResolvedValue({ data: {} } as never)
  jest.mocked(busesApi.getById).mockResolvedValue({ data: published } as never)
})

afterEach(async () => {
  await cleanup()
})

describe('adding a bus', () => {
  it('publishes in one request, clears the draft and opens the new ad', async () => {
    await publish()

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(busesApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ images: ['https://files/new.jpg'], price: 9000, operationId: 'c2b3e8a4-5678-4abc-9def-0123456789ab' }),
    )
    expect(useBusWizardStore.getState().formData.title).toBe('')
    await press('publish-success-primary-btn')
    expect(router.replace).toHaveBeenCalledWith('/buses/bus-9')
  })

  it('starts another empty ad from the success page', async () => {
    await publish()
    await waitFor(() => expect(screen.getByText('أضف باص ثاني')).toBeTruthy())

    await press('publish-success-secondary-btn')

    expect(screen.queryByTestId('publish-success-view')).toBeNull()
    expect(screen.getByText('خلنا نبدأ بالباص')).toBeTruthy()
  })

  it('goes home on the hardware back once published, never back to the form', async () => {
    let back: () => boolean | null | undefined = () => false
    const listen = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      back = handler as () => boolean
      return { remove: jest.fn() }
    })
    await publish()
    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())

    await act(async () => {
      expect(back()).toBe(true)
    })

    expect(router.replace).toHaveBeenCalledWith('/')
    listen.mockRestore()
  })

  it('sends no ad when a photo does not upload', async () => {
    jest.mocked(uploadsApi.single).mockRejectedValue(new Error('network'))

    await publish()

    await waitFor(() => expect(uploadsApi.single).toHaveBeenCalled())
    expect(busesApi.create).not.toHaveBeenCalled()
    expect(screen.queryByTestId('publish-success-view')).toBeNull()
    expect(useBusWizardStore.getState().formData.title).toBe(written.title)
  })

  it('offers a written model when the maker is not listed', async () => {
    useBusWizardStore.getState().updateFields({ ...written, manufacturerId: 'custom', modelId: 'custom' })
    useBusWizardStore.getState().setStep(3)
    await show(<BusAddPage />)

    expect(screen.getByTestId('input-make')).toBeTruthy()
    expect(screen.getByTestId('input-model')).toBeTruthy()
    expect(screen.queryByTestId('pick-model')).toBeNull()
  })

  it('shows the saved draft by its title', async () => {
    useBusWizardStore.getState().updateFields(written)

    await show(<BusDraftPage />)

    expect(screen.getByText(written.title)).toBeTruthy()
  })
})

describe('editing a bus', () => {
  it('saves one changed section with the version it opened', async () => {
    await openEdit()
    await screen.findByTestId('edit-section-4')

    await press('edit-section-4')
    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-price'), '8500')
    })
    await press('edit-section-done')
    await press('edit-save')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(busesApi.update).toHaveBeenCalledWith('bus-1', expect.objectContaining({ price: 8500, version: 4 }))
    expect(jest.mocked(busesApi.update).mock.calls[0][1]).not.toHaveProperty('images')
  })

  it('leaves a section with something wrong in it by going back, and says what on save', async () => {
    await openEdit()
    await screen.findByTestId('edit-section-1')

    await press('edit-section-3')
    await act(async () => {
      fireEvent.changeText(screen.getByTestId('input-title'), '')
    })
    await press('edit-section-done')
    await press('form-back')

    expect(screen.getByTestId('edit-section-1')).toBeTruthy()
    await press('edit-save')
    expect(screen.getByText('يجب أن يكون العنوان 3 أحرف على الأقل')).toBeTruthy()
    expect(busesApi.update).not.toHaveBeenCalled()
  })

  it('opens straight on the photos when asked to', async () => {
    await openEdit('bus-1', { step: 'images' })

    expect(await screen.findByTestId('thumb-0')).toBeTruthy()
  })

  it('keeps the deal type of a rented bus', async () => {
    jest.mocked(busesApi.getById).mockResolvedValue({ data: { ...published, dealType: 'RENTAL', status: 'RENTED' } } as never)
    await openEdit()
    await screen.findByTestId('edit-section-1')

    await press('edit-section-1')

    expect(screen.getByText('الإعلان مؤجر الآن. أعد إتاحته للإيجار أولاً لتغيير نوعه')).toBeTruthy()
    expect(screen.queryByTestId('choice-dealType-SALE')).toBeNull()
  })

  it('offers to try again when the ad cannot be read offline', async () => {
    jest.mocked(busesApi.getById).mockRejectedValueOnce(new AxiosError('Network Error', 'ERR_NETWORK'))
    await openEdit()
    await screen.findByTestId('detail-state-offline')

    await act(async () => {
      fireEvent.press(screen.getByText('إعادة المحاولة'))
    })

    expect(await screen.findByTestId('edit-section-1')).toBeTruthy()
  })

  it('says the ad is not there when the route names none', async () => {
    await openEdit('')

    expect(screen.getByTestId('detail-state-not-found')).toBeTruthy()
    expect(busesApi.getById).not.toHaveBeenCalled()
  })
})
