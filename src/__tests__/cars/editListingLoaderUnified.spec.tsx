import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react-native'
import { AxiosError } from 'axios'
import EditListingLoader from '../../../app/post/edit/[id]'
import { servicesApi } from '../../api/services'
import { useLocalSearchParams } from 'expo-router'

jest.mock('../../../app/post/edit/[id]', () => {
  const actual = jest.requireActual('../../../app/post/edit/[id]')
  return actual
})

jest.mock('../../api/services')
jest.mock('../../api/listings')
jest.mock('../../api/buses')
jest.mock('../../api/equipment')
jest.mock('../../api/services')
jest.mock('../../api/cars', () => ({
  carsApi: {
    getBrands: jest.fn().mockResolvedValue([]),
    getModels: jest.fn().mockResolvedValue([]),
    getTrims: jest.fn().mockResolvedValue([]),
  },
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useLocalSearchParams: jest.fn(),
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
  },
}))

jest.mock('../../store/dialogStore', () => ({
  dialogService: {
    alert: jest.fn(),
    confirm: jest.fn(),
  },
}))

describe('EditListingLoader S3 Unified ListingStates & Retry', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders classified ListingStates when an edit cannot read its ad, and retries on press', async () => {
    ;(useLocalSearchParams as jest.Mock).mockReturnValue({
      id: 'srv-123',
      type: 'services',
    })

    const mockGetById = servicesApi.getById as jest.Mock
    mockGetById.mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))

    render(<EditListingLoader />)

    await waitFor(() => {
      expect(screen.getByTestId('detail-state-offline')).toBeTruthy()
      expect(screen.getByText('لا يوجد اتصال بالإنترنت')).toBeTruthy()
    })

    // Mock successful retry
    mockGetById.mockReset()
    mockGetById.mockResolvedValueOnce({ data: { id: 'srv-123', title: 'تبديل زيت', price: 5 } })

    const retryBtn = screen.getByLabelText('إعادة المحاولة')
    await act(async () => {
      fireEvent.press(retryBtn)
    })

    await waitFor(() => {
      expect(mockGetById).toHaveBeenCalledWith('srv-123')
    })
  })
})
