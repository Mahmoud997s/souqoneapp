import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'
import { MyListingsVisualFilters } from '../../components/profile/MyListingsVisualFilters'

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}))

describe('D-515 G5 My Listings fixes (N17)', () => {
  it('N17: MyListingsVisualFilters renders 7 segmented tabs (الكل 0.8 + 6 verticals 1.0, 12pt/13pt) on the shared GlassSegmentedTabs', async () => {
    const screen = await render(
      <MyListingsVisualFilters
        activeCategory="all"
        activeSubFilter="all"
        onSelectCategory={jest.fn()}
        onSelectSubFilter={jest.fn()}
        counts={{ all: 8, cars: 3, buses: 1, equipment: 1, parts: 1, services: 1, operators: 1 }}
      />
    )

    expect(screen.getByTestId('my-listings-category-tabs')).toBeTruthy()
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(7)
    expect(StyleSheet.flatten(tabs[0].props.style).flex).toBe(0.8)
    expect(StyleSheet.flatten(tabs[1].props.style).flex).toBe(1)

    const label = screen.getByText('معدات')
    expect(StyleSheet.flatten(label.props.style).fontSize).toBe(12)
    expect(label.props.adjustsFontSizeToFit).toBe(true)

    const countLabel = screen.getByText('8')
    expect(StyleSheet.flatten(countLabel.props.style).fontSize).toBe(13)

    // Status chips row stays intact below
    expect(screen.getByText('جميع الإعلانات')).toBeTruthy()
    expect(screen.getByText('نشط')).toBeTruthy()
    expect(screen.getByText('مسودة')).toBeTruthy()
    expect(screen.getByText('مؤرشف')).toBeTruthy()
  })

})
