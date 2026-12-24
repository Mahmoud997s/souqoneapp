import React from 'react'
import { StyleSheet } from 'react-native'
import { render, screen, cleanup, fireEvent } from '@testing-library/react-native'
import { SearchHeaderBar } from '../../screens/search/components/SearchHeaderBar'
import { TopBarTokens } from '../../constants/topBarTokens'
import { InputTypography } from '../../constants/typography'

// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

// Mock vector icons
jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `icon-${String(props.name)}`, ...props }),
    MaterialCommunityIcons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `m-icon-${String(props.name)}`, ...props }),
  }
})

describe('D-175a Pre-Change Characterization Tests (Geometry & Behavior Baseline)', () => {
  afterEach(() => {
    cleanup()
  })

  describe('1. SearchHeaderBar geometry and elements (D-451: rebuilt on BrowseHeader)', () => {
    it('(a) renders the shared BrowseHeader search pill with no back button', async () => {
      await render(
        <SearchHeaderBar
          query=""
          onChangeText={jest.fn()}
          onSubmit={jest.fn()}
          onClear={jest.fn()}
          activeFiltersCount={0}
          onOpenFilters={jest.fn()}
        />
      )

      expect(screen.getByTestId('browse-header-search')).toBeTruthy()
      expect(screen.queryByTestId('browse-header-back')).toBeNull()
    })

    it('(b) search pill follows TopBarTokens, input 14 with no line height, badge shows count', async () => {
      await render(
        <SearchHeaderBar
          query="نيسان"
          onChangeText={jest.fn()}
          onSubmit={jest.fn()}
          onClear={jest.fn()}
          activeFiltersCount={2}
          onOpenFilters={jest.fn()}
        />
      )

      const searchContainer = screen.getByTestId('browse-header-search')
      const containerStyle = StyleSheet.flatten(searchContainer.props.style)
      expect(containerStyle.height).toBe(TopBarTokens.searchHeight)
      expect(containerStyle.borderRadius).toBe(TopBarTokens.searchRadius)

      const input = screen.getByTestId('browse-header-search-input')
      const inputStyle = StyleSheet.flatten(input.props.style)
      expect(inputStyle).toMatchObject(InputTypography.body.regular)
      expect(inputStyle.lineHeight).toBeUndefined()

      const filterBtn = screen.getByTestId('browse-header-filter')
      const btnStyle = StyleSheet.flatten(filterBtn.props.style)
      expect(btnStyle.width).toBe(TopBarTokens.buttonSize)
      expect(btnStyle.height).toBe(TopBarTokens.buttonSize)
      expect(btnStyle.borderRadius).toBe(TopBarTokens.buttonRadius)
      expect(filterBtn.props.hitSlop).toEqual(TopBarTokens.buttonHitSlop)

      expect(screen.getByTestId('browse-header-filter-badge')).toBeTruthy()
      expect(screen.getByTestId('browse-header-filter-badge-text').props.children).toBe(2)
    })

    it('(c) typing, submit, clear, and filter handlers fire', async () => {
      const onChangeText = jest.fn()
      const onSubmit = jest.fn()
      const onClear = jest.fn()
      const onOpenFilters = jest.fn()

      const { getByTestId, getByPlaceholderText } = await render(
        <SearchHeaderBar
          query="لكزس"
          onChangeText={onChangeText}
          onSubmit={onSubmit}
          onClear={onClear}
          activeFiltersCount={0}
          onOpenFilters={onOpenFilters}
        />
      )

      const input = getByPlaceholderText('ابحث عن سيارات، معدات، قطع غيار...')
      fireEvent.changeText(input, 'تويوتا')
      expect(onChangeText).toHaveBeenCalledWith('تويوتا')

      fireEvent(input, 'submitEditing')
      expect(onSubmit).toHaveBeenCalledTimes(1)

      fireEvent.press(getByTestId('browse-header-search-clear'))
      expect(onClear).toHaveBeenCalledTimes(1)

      fireEvent.press(getByTestId('browse-header-filter'))
      expect(onOpenFilters).toHaveBeenCalledTimes(1)
    })
  })
})
