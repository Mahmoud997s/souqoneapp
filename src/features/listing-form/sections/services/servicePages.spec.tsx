import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { servicesApi } from '../../../../api/services'
import { uploadsApi } from '../../../../api/uploads'
import { useAuthStore } from '../../../../store/authStore'
import { useServiceWizardStore } from '../../../../store/serviceWizardStore'
import { toastService } from '../../../../store/toastStore'
import { makeAuthUser } from '../../../../__tests__/helpers/typedFixtures'
import { ServiceAddPage, ServiceDraftPage, ServiceEditPage } from './pages'

jest.mock('expo-file-system', () => jest.requireActual('../../../../__tests__/helpers/phoneFiles').expoFileSystem)
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', MaterialCommunityIcons: 'MaterialCommunityIcons' }))
jest.mock('expo-image', () => ({ Image: 'Image' }))
jest.mock('../../../../components/ui/MapLocationPicker', () => ({ MapLocationPicker: () => null }))
jest.mock('../../../../hooks/useProfilePhoneGuard', () => ({ useProfilePhoneGuard: () => ({ hasPhone: true }) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('expo-router', () => require('../../../../__tests__/helpers/mockExpoRouter').createExpoRouterMock({}))
jest.mock('../../../../api/uploads', () => ({ uploadsApi: { single: jest.fn() } }))
jest.mock('../../../../api/services', () => ({ servicesApi: { getById: jest.fn(), create: jest.fn(), update: jest.fn() } }))
jest.mock('../../../../utils/fileUploadHelper', () => ({
  buildUploadFilePayload: jest.fn(() => ({ uri: 'file:///service.jpg', name: 'service.jpg', type: 'image/jpeg' })),
}))

const published = {
  id: 'srv-1',
  version: 4,
  serviceType: 'MAINTENANCE',
  providerType: 'WORKSHOP',
  providerName: 'كراج النجوم',
  title: 'صيانة وفحص شامل',
  description: 'فحص كمبيوتر وميكانيكا عامة',
  priceFrom: '5',
  governorateId: 1,
  wilayaId: 2,
  workingDays: ['السبت'],
  images: [{ id: 'img-1', url: 'https://files/a.jpg' }],
}

const written = {
  serviceType: 'MAINTENANCE',
  providerType: 'WORKSHOP',
  providerName: 'كراج النجوم',
  title: 'صيانة وفحص شامل',
  description: 'فحص كمبيوتر وميكانيكا عامة',
  priceFrom: '5',
  governorateId: 1,
  wilayaId: 2,
  images: [{ uri: 'file:///service.jpg' }],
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
  useServiceWizardStore.getState().updateFields(form)
  useServiceWizardStore.getState().setStep(step)
  await show(<ServiceAddPage />)
}

const held = () => useServiceWizardStore.getState().formData

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(toastService, 'show').mockImplementation(() => '')
  useServiceWizardStore.getState().resetForm()
  useAuthStore.setState({ user: makeAuthUser({ id: 'u1' }), isLoggedIn: true })
  jest.mocked(uploadsApi.single).mockResolvedValue({ data: { url: 'https://files/new.jpg' } } as never)
  jest.mocked(servicesApi.create).mockResolvedValue({ data: { id: 'srv-9' } } as never)
  jest.mocked(servicesApi.update).mockResolvedValue({ data: {} } as never)
  jest.mocked(servicesApi.getById).mockResolvedValue({ data: published } as never)
})

afterEach(async () => {
  await cleanup()
})

describe('adding a service', () => {
  it('publishes in one request with its photos, and offers another', async () => {
    await standOn(6)
    await press('wizard-next-btn')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(servicesApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ images: ['https://files/new.jpg'], priceFrom: 5, operationId: 'c2b3e8a4-5678-4abc-9def-0123456789ab' }),
    )
    expect(held().title).toBe('')
    await press('publish-success-secondary-btn')
    expect(screen.getByTestId('choice-serviceType-TOWING')).toBeTruthy()
  })

  it('keeps the draft and sends nothing when a photo cannot be uploaded', async () => {
    jest.mocked(uploadsApi.single).mockRejectedValue(new Error('offline'))
    await standOn(6)

    await press('wizard-next-btn')

    expect(servicesApi.create).not.toHaveBeenCalled()
    expect(held().title).toBe(written.title)
  })

  it('offers the specialisations of the chosen type, once one is chosen', async () => {
    await standOn(3, { ...written, serviceType: '' })
    expect(screen.queryByTestId('choice-specializations-AC_REPAIR')).toBeNull()

    await act(async () => {
      useServiceWizardStore.getState().updateFields({ serviceType: 'MAINTENANCE' })
    })
    await press('choice-specializations-AC_REPAIR')

    expect(held().specializations).toEqual(['AC_REPAIR'])
  })

  it('picks a usual week in one press, a day more or less, and clears', async () => {
    await standOn(4)

    await press('choice-week-work')
    expect(held().workingDays).toHaveLength(6)
    await press('choice-workingDays-الجمعة')
    expect(held().workingDays).toHaveLength(7)
    await press('choice-week-none')

    expect(held().workingDays).toEqual([])
  })

  it('takes a time and lets it be cleared', async () => {
    await standOn(4, { ...written, workingHoursOpen: '08:00' })
    expect(screen.getByText('08:00 ص')).toBeTruthy()

    await press('time-clear-workingHoursOpen')

    expect(held().workingHoursOpen).toBe('')
  })

  it('takes a price typed in Arabic digits', async () => {
    await standOn(5)

    await write('input-priceTo', '٤٥')

    expect(held().priceTo).toBe('45')
  })

  it('shows the saved draft by its title', async () => {
    useServiceWizardStore.getState().updateFields(written)

    await show(<ServiceDraftPage />)

    expect(screen.getByText(written.title)).toBeTruthy()
  })
})

describe('editing a service', () => {
  it('saves one changed section with the version it opened', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: 'srv-1' })
    await show(<ServiceEditPage />)
    await screen.findByTestId('edit-section-5')

    await press('edit-section-5')
    await write('input-priceFrom', '7')
    await press('edit-section-done')
    await press('edit-save')

    await waitFor(() => expect(screen.getByTestId('publish-success-view')).toBeTruthy())
    expect(servicesApi.update).toHaveBeenCalledWith('srv-1', expect.objectContaining({ priceFrom: 7, version: 4 }))
    expect(jest.mocked(servicesApi.update).mock.calls[0][1]).not.toHaveProperty('images')
  })
})
