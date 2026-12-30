import React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { GovernorateWilayaSelect } from './GovernorateWilayaSelect'
import { locationsApi } from '../../api/locations'
import { toastService } from '../../store/toastStore'

jest.mock('../../api/locations', () => ({
  locationsApi: { getGovernorates: jest.fn(), getWilayas: jest.fn() },
}))
jest.mock('../../store/toastStore', () => ({ toastService: { show: jest.fn() } }))
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))
jest.mock('./ModalToastHost', () => ({ ModalToastHost: () => null }))

const governorates = [{ id: 1, nameAr: 'مسقط', nameEn: 'Muscat' }]
const select = (governorateId: number | null) => (
  <GovernorateWilayaSelect governorateId={governorateId} wilayaId={null} onLocationChange={jest.fn()} fieldStyle="labeled" />
)

describe('GovernorateWilayaSelect when a list cannot be read', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(locationsApi.getGovernorates as jest.Mock).mockResolvedValue(governorates)
    ;(locationsApi.getWilayas as jest.Mock).mockResolvedValue([])
  })

  it('says so, and reads the governorates again when the list is opened', async () => {
    ;(locationsApi.getGovernorates as jest.Mock).mockRejectedValueOnce(new Error('offline'))
    await render(select(null))
    await waitFor(() =>
      expect(toastService.show).toHaveBeenCalledWith({ kind: 'error', title: 'تعذر تحميل قائمة المحافظات' }),
    )

    await fireEvent.press(screen.getByTestId('gov-picker-btn'))
    expect(await screen.findByText('مسقط')).toBeTruthy()
  })

  it('says so, and reads the wilayas again when the list is opened', async () => {
    ;(locationsApi.getWilayas as jest.Mock)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue([{ id: 10, nameAr: 'السيب', nameEn: 'Seeb' }])
    await render(select(1))
    await waitFor(() =>
      expect(toastService.show).toHaveBeenCalledWith({ kind: 'error', title: 'تعذر تحميل قائمة الولايات' }),
    )

    await fireEvent.press(screen.getByTestId('wilaya-picker-btn'))
    expect(await screen.findByText('السيب')).toBeTruthy()
  })

  it('drops a late answer for a governorate that is no longer chosen', async () => {
    let answerFirst!: (value: unknown) => void
    ;(locationsApi.getWilayas as jest.Mock)
      .mockImplementationOnce(() => new Promise((resolve) => { answerFirst = resolve }))
      .mockResolvedValue([{ id: 20, nameAr: 'صلالة', nameEn: 'Salalah' }])
    const view = await render(select(1))
    await view.rerender(select(2))
    await act(async () => {
      answerFirst([{ id: 10, nameAr: 'السيب', nameEn: 'Seeb' }])
    })

    await fireEvent.press(screen.getByTestId('wilaya-picker-btn'))
    expect(await screen.findByText('صلالة')).toBeTruthy()
    expect(screen.queryByText('السيب')).toBeNull()
  })
})
