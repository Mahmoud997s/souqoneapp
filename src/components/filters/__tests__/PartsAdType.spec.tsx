import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PartsFilterBottomSheet } from '../../parts/PartsFilterBottomSheet'

jest.mock('../../../api/locations', () => ({
  locationsApi: { getGovernorates: () => Promise.resolve([]), getWilayas: () => Promise.resolve([]) },
}))

describe('the ad type in the filters of the parts', () => {
  it('applies the value picked from its list', async () => {
    const onApplyFilters = jest.fn()
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
    await render(
      <QueryClientProvider client={client}>
        <PartsFilterBottomSheet visible onClose={jest.fn()} initialFilters={{}} onApplyFilters={onApplyFilters} />
      </QueryClientProvider>,
    )
    await fireEvent.press(screen.getByText('المزيد من الفلاتر'))
    await fireEvent.press(within(screen.getByText('نوع الإعلان').parent!).getByText('الكل'))
    await fireEvent.press(screen.getByText('مطلوب'))
    await fireEvent.press(screen.getByTestId('filter-sheet-apply-btn'))

    expect(onApplyFilters).toHaveBeenCalledWith(expect.objectContaining({ dealType: 'WANTED' }))
  })
})
