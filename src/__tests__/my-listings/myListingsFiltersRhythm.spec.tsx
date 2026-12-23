import React from 'react'
import { StyleSheet } from 'react-native'
import { render } from '@testing-library/react-native'
import { MyListingsVisualFilters } from '../../components/profile/MyListingsVisualFilters'
import { Spacing } from '../../constants/spacing'

describe('My listings: the room around the filters (D-158)', () => {
  it('MyListingsVisualFilters specifies exact vertical tokens (12 top, 8 between, 12 bottom)', async () => {
    const { getByTestId } = await render(
      <MyListingsVisualFilters
        activeCategory="all"
        activeSubFilter="all"
        onSelectCategory={jest.fn()}
        onSelectSubFilter={jest.fn()}
      />
    )

    const base = getByTestId('visual-filters-base')
    const segmented = getByTestId('visual-filters-segmented-wrapper')
    const contentArea = getByTestId('visual-filters-content-area')

    const baseStyle = StyleSheet.flatten(base.props.style)
    const segmentedStyle = StyleSheet.flatten(segmented.props.style)
    const contentAreaStyle = StyleSheet.flatten(contentArea.props.style)

    // Header -> Tabs: space3 (12)
    expect(segmentedStyle.marginTop).toBe(Spacing.space3)
    expect(segmentedStyle.marginTop).toBe(12)

    // Tabs -> Chips: unified D-377 sectionGap space3 (12) with 0 extra padding
    expect(segmentedStyle.marginBottom).toBe(Spacing.space3)
    expect(segmentedStyle.marginBottom).toBe(12)
    expect(contentAreaStyle.paddingTop).toBe(0)

    // Chips -> first section title: space3 (12)
    expect(baseStyle.paddingBottom).toBe(Spacing.space3)
    expect(baseStyle.paddingBottom).toBe(12)
  })
})
