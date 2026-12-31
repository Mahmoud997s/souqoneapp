import React from 'react'
import { render, waitFor } from '@testing-library/react-native'
import EditListingLoader from '../../app/post/edit/[id]'
import { partsApi } from '../api/parts'
import { listingsApi } from '../api/listings'
import { busesApi } from '../api/buses'
import { servicesApi } from '../api/services'
import { usePartWizardStore } from '../store/partWizardStore'
import { useCarWizardStore } from '../store/carWizardStore'
import { useBusWizardStore } from '../store/busWizardStore'
import { router, useLocalSearchParams } from 'expo-router'

jest.mock('../../src/api/parts')
jest.mock('../../src/api/listings')
jest.mock('../../src/api/buses')
jest.mock('../../src/api/equipment')
jest.mock('../../src/api/services')
jest.mock('../../src/api/cars', () => ({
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

describe('EditListingLoader Parts & Multi-Vertical Dispatcher', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    usePartWizardStore.getState().resetForm()
    useCarWizardStore.getState().resetForm()
    useBusWizardStore.getState().resetForm()
  })

  it('sends a part edit to its own edit page', async () => {
    ;(useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'part-888', type: 'parts' })
    await render(<EditListingLoader />)

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith({ pathname: '/parts/edit/[id]', params: { id: 'part-888' } })
    })
    expect(partsApi.getById).not.toHaveBeenCalled()
  })

  it('intercepts type="bus" and redirects to canonical /buses/edit/:id', async () => {
    ;(useLocalSearchParams as jest.Mock).mockReturnValue({
      id: 'bus-101',
      type: 'buses',
    })

    await render(<EditListingLoader />)

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith({ pathname: '/buses/edit/[id]', params: { id: 'bus-101' } })
    })
  })

  it('sends a service edit to its own edit page', async () => {
    ;(useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'srv-202', type: 'services' })

    await render(<EditListingLoader />)

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith({ pathname: '/services/edit/[id]', params: { id: 'srv-202' } })
    })
    expect(servicesApi.getById).not.toHaveBeenCalled()
  })

  it('redirects to home if attempting to edit parked categories like jobs', async () => {
    ;(useLocalSearchParams as jest.Mock).mockReturnValue({
      id: 'job-505',
      type: 'jobs',
    })

    await render(<EditListingLoader />)

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/(tabs)')
    })
  })

  it('redirects to home if attempting to edit parked categories like transport', async () => {
    ;(useLocalSearchParams as jest.Mock).mockReturnValue({
      id: 'tr-606',
      type: 'transport',
    })

    await render(<EditListingLoader />)

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/(tabs)')
    })
  })
})
