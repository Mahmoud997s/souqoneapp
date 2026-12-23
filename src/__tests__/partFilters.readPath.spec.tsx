import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react-native'
import { PartsFilterBottomSheet } from '../components/parts/PartsFilterBottomSheet'
import {
  WARRANTY_DURATION_LABELS,
  QUANTITY_LABELS,
  VEHICLE_TYPE_LABELS,
  PART_WARRANTY_OPTIONS,
  VEHICLE_TYPE_FILTER_OPTIONS,
} from '../constants/parts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

jest.mock('../components/ui/RangeSlider', () => ({
  RangeSlider: () => <></>,
}))
jest.mock('../../src/hooks/useCars', () => ({
  useBrands: () => ({ data: [] }),
}))
jest.mock('../../src/api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn().mockResolvedValue([]),
    getWilayas: jest.fn().mockResolvedValue([]),
  },
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('the part filters', () => {
  it('centralized constants export valid lookups matching options', () => {
    expect(WARRANTY_DURATION_LABELS.SIX_MONTHS).toBe('6 أشهر')
    expect(QUANTITY_LABELS.ONE).toBe('1')
    expect(VEHICLE_TYPE_LABELS.CAR).toBe('سيارات')
    expect(VEHICLE_TYPE_LABELS.BUS).toBe('باصات')
    expect(VEHICLE_TYPE_LABELS.EQUIPMENT).toBe('معدات')
    expect(PART_WARRANTY_OPTIONS).toHaveLength(2)
    expect(VEHICLE_TYPE_FILTER_OPTIONS).toHaveLength(3)
  })

  it('PartsFilterBottomSheet displays hasWarranty and compatibleVehicleType correctly', async () => {
    const onApplyMock = jest.fn()

    await render(
      <PartsFilterBottomSheet
        visible={true}
        onClose={jest.fn()}
        initialFilters={{
          hasWarranty: true,
          compatibleVehicleType: 'CAR',
        }}
        onApplyFilters={onApplyMock}
      />,
      { wrapper: createWrapper() }
    )

    // Click "المزيد من الفلاتر" to expose expanded sections
    await fireEvent.press(screen.getByText('المزيد من الفلاتر'))

    // The selectors should show current values
    expect(await screen.findByText('يوجد ضمان')).toBeTruthy()
    expect(await screen.findByText('سيارات')).toBeTruthy()
  })
})
