import React from 'react'
import { StyleSheet } from 'react-native'
import { render, fireEvent, cleanup } from '@testing-library/react-native'
import {
  SearchCategoryTabs,
  SEARCH_CATEGORY_TABS,
} from '../../screens/search/components/SearchCategoryTabs'
import { Colors } from '../../constants/colors'
import { Fonts } from '../../constants/typography'

// The real track is gesture/reanimated based; the mock records what it is given.
jest.mock('../../components/ui/PhysicalHorizontalTrack', () => {
  const ReactLib = require('react')
  const { View } = require('react-native')
  return {
    PhysicalHorizontalTrack: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(View, { testID: 'mock-physical-track' }, children),
  }
})

describe('SearchCategoryTabs — MyListings VisualFilters Parity (D-163d) + D-451 tabs', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders «الكل» first, then the registry tabs including operators', () => {
    expect(SEARCH_CATEGORY_TABS.map((c) => c.id)).toEqual([
      'all',
      'cars',
      'parts',
      'buses',
      'equipment',
      'services',
      'operators',
    ])
    expect(SEARCH_CATEGORY_TABS[0].label).toBe('الكل')
  })

  it('labels the heavy-equipment tab «معدات ثقيلة» and the operators tab «مشغّلين»', async () => {
    const { getByTestId } = await render(
      <SearchCategoryTabs selectedCategory="all" onSelectCategory={jest.fn()} />
    )
    expect(getByTestId('category-tab-text-equipment').props.children).toBe('معدات ثقيلة')
    expect(getByTestId('category-tab-text-operators').props.children).toBe('مشغّلين')
  })

  it('scrolls on PhysicalHorizontalTrack (opens at the start, «الكل» selected) instead of a horizontal ScrollView', async () => {
    const { getByTestId } = await render(
      <SearchCategoryTabs selectedCategory="all" onSelectCategory={jest.fn()} />
    )
    // PhysicalHorizontalTrack is anchored to the physical right (translateX 0 = start),
    // so its first child is the first visible tab.
    const track = getByTestId('mock-physical-track')
    expect(track.children[0]).toBe(getByTestId('category-tab-all'))
    expect(getByTestId('category-tab-all').props.accessibilityState).toEqual({ selected: true })
  })

  it('matches the segmented tab styling with >= 4.5:1 text colours', async () => {
    const { getByTestId } = await render(
      <SearchCategoryTabs selectedCategory="cars" onSelectCategory={jest.fn()} />
    )

    const activeTab = getByTestId('category-tab-cars')
    const activeStyle = StyleSheet.flatten(activeTab.props.style)
    expect(activeStyle.borderRadius).toBe(6)
    expect(activeStyle.backgroundColor).toBe('#ffffff')

    const activeTextStyle = StyleSheet.flatten(getByTestId('category-tab-text-cars').props.style)
    expect(activeTextStyle.color).toBe(Colors.primaryText)
    expect(activeTextStyle.fontFamily).toBe(Fonts.heavy)

    const inactiveStyle = StyleSheet.flatten(getByTestId('category-tab-parts').props.style)
    expect(inactiveStyle.borderRadius).toBe(6)
    expect(inactiveStyle.backgroundColor).toBe('transparent')

    const inactiveTextStyle = StyleSheet.flatten(getByTestId('category-tab-text-parts').props.style)
    expect(inactiveTextStyle.color).toBe(Colors.slateSecondary)
  })

  it('calls onSelectCategory when a tab is pressed', async () => {
    const onSelectCategory = jest.fn()
    const { getByTestId } = await render(
      <SearchCategoryTabs selectedCategory="all" onSelectCategory={onSelectCategory} />
    )
    fireEvent.press(getByTestId('category-tab-buses'))
    expect(onSelectCategory).toHaveBeenCalledWith('buses')
    fireEvent.press(getByTestId('category-tab-operators'))
    expect(onSelectCategory).toHaveBeenCalledWith('operators')
  })
})
