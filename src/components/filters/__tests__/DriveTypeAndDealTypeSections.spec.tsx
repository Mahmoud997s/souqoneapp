import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { FilterBottomSheet } from '../FilterBottomSheet'
import { PartsFilterBottomSheet } from '../../parts/PartsFilterBottomSheet'

jest.mock('../../../api/locations', () => ({
  locationsApi: { getGovernorates: () => Promise.resolve([]), getWilayas: () => Promise.resolve([]) },
}))

jest.mock('../../../api/cars', () => ({
  carsApi: { getBrands: () => Promise.resolve([]), getModels: () => Promise.resolve([]), getTrims: () => Promise.resolve([]) },
}))

describe('drive type and ad type in the filter sheets', () => {
  it.each([
    ['cars drive type', FilterBottomSheet, 'نظام الدفع', 'دفع رباعي (4WD)', { driveType: '4WD' }],
    ['parts ad type', PartsFilterBottomSheet, 'نوع الإعلان', 'مطلوب', { dealType: 'WANTED' }],
  ])('%s: applies the value picked from its list', async (_case, Sheet, title, option, applied) => {
    const onApplyFilters = jest.fn()
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
    await render(
      <QueryClientProvider client={client}>
        <Sheet visible onClose={jest.fn()} initialFilters={{}} onApplyFilters={onApplyFilters} />
      </QueryClientProvider>,
    )
    await fireEvent.press(screen.getByText('المزيد من الفلاتر'))
    await fireEvent.press(within(screen.getByText(title).parent!).getByText('الكل'))
    await fireEvent.press(screen.getByText(option))
    await fireEvent.press(screen.getByTestId('filter-sheet-apply-btn'))

    expect(onApplyFilters).toHaveBeenCalledWith(expect.objectContaining(applied))
  })
})
