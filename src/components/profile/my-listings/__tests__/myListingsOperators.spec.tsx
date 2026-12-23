import { MY_LISTINGS_SECTIONS_CONFIG } from '../../../../constants/myListingsSections'
import { MAIN_CATEGORY_TABS } from '../../MyListingsVisualFilters'

// TASK 4b reverses D-154: operators show in my listings with their availability switch.
describe('My Listings — operators section (TASK 4b)', () => {
  it('lists the operator section last, under the operators category', () => {
    expect(MY_LISTINGS_SECTIONS_CONFIG.map((s) => s.entityType)).toEqual([
      'car',
      'bus',
      'equipment',
      'part',
      'service',
      'operator',
    ])
    expect(MY_LISTINGS_SECTIONS_CONFIG.find((s) => s.entityType === 'operator')?.categoryId).toBe('operators')
  })

  it('adds an operators tab whose sub-filters are the availability labels from the contract', () => {
    expect(MAIN_CATEGORY_TABS.map((c) => c.id)).toEqual(['all', 'cars', 'buses', 'equipment', 'parts', 'services', 'operators'])
    const operators = MAIN_CATEGORY_TABS.find((c) => c.id === 'operators')
    expect(operators?.items.map((item) => item.label)).toEqual(['كل المشغلين', 'متاح للعمل الآن', 'غير متاح حالياً'])
  })
})
