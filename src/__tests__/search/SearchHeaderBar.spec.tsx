import React from 'react'
import { StyleSheet } from 'react-native'
import { render, fireEvent, cleanup } from '@testing-library/react-native'
import {
  SearchHeaderBar,
  SEARCH_HEADER_PLACEHOLDER,
  SEARCH_INPUT_FONT_SIZE,
} from '../../screens/search/components/SearchHeaderBar'
import { TopBarTokens } from '../../constants/topBarTokens'
import { lineHeightFor } from '../../constants/typography'

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    BlurView: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: 'mock-blur-view', ...props }),
  }
})

function renderHeader(overrides: Partial<React.ComponentProps<typeof SearchHeaderBar>> = {}) {
  return render(
    <SearchHeaderBar
      query="تويوتا"
      onChangeText={jest.fn()}
      onSubmit={jest.fn()}
      onClear={jest.fn()}
      activeFiltersCount={3}
      onOpenFilters={jest.fn()}
      {...overrides}
    />
  )
}

describe('SearchHeaderBar = BrowseHeader (D-451 §1)', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders the browse header search pill and filter button, without a back button', async () => {
    const { getByTestId, queryByTestId } = await renderHeader()

    const pill = getByTestId('browse-header-search')
    const pillStyle = StyleSheet.flatten(pill.props.style)
    expect(pillStyle.height).toBe(TopBarTokens.searchHeight)
    expect(pillStyle.borderRadius).toBe(TopBarTokens.searchRadius)

    const filterBtn = getByTestId('browse-header-filter')
    const btnStyle = StyleSheet.flatten(filterBtn.props.style)
    expect(btnStyle.width).toBe(TopBarTokens.buttonSize)
    expect(btnStyle.height).toBe(TopBarTokens.buttonSize)
    expect(filterBtn.props.hitSlop).toEqual(TopBarTokens.buttonHitSlop)

    expect(queryByTestId('browse-header-back')).toBeNull()
    expect(getByTestId('browse-header-no-back')).toBeTruthy()
  })

  it('uses 14pt input text with lineHeightFor(14) and the muted placeholder token', async () => {
    const { getByPlaceholderText } = await renderHeader()
    const input = getByPlaceholderText(SEARCH_HEADER_PLACEHOLDER)
    const inputStyle = StyleSheet.flatten(input.props.style)
    expect(SEARCH_INPUT_FONT_SIZE).toBe(14)
    expect(inputStyle.fontSize).toBe(14)
    expect(inputStyle.lineHeight).toBe(lineHeightFor(14))
    expect(inputStyle.fontFamily).toBe(TopBarTokens.searchFontFamily)
    expect(input.props.placeholderTextColor).toBe(TopBarTokens.searchPlaceholderColor)
    expect(input.props.autoCorrect).toBe(false)
  })

  it('shows the active filters count on the badge', async () => {
    const { getByTestId } = await renderHeader({ activeFiltersCount: 3 })
    expect(getByTestId('browse-header-filter-badge-text').props.children).toBe(3)
  })

  it('fires change, submit, clear (screen clearQuery) and filter handlers', async () => {
    const onChangeText = jest.fn()
    const onSubmit = jest.fn()
    const onClear = jest.fn()
    const onOpenFilters = jest.fn()
    const { getByPlaceholderText, getByTestId } = await renderHeader({
      query: 'نيسان',
      onChangeText,
      onSubmit,
      onClear,
      onOpenFilters,
      activeFiltersCount: 0,
    })

    const input = getByPlaceholderText(SEARCH_HEADER_PLACEHOLDER)
    fireEvent.changeText(input, 'لكزس')
    expect(onChangeText).toHaveBeenCalledWith('لكزس')

    fireEvent(input, 'submitEditing')
    expect(onSubmit).toHaveBeenCalledTimes(1)

    fireEvent.press(getByTestId('browse-header-search-clear'))
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(onChangeText).toHaveBeenCalledTimes(1)

    fireEvent.press(getByTestId('browse-header-filter'))
    expect(onOpenFilters).toHaveBeenCalledTimes(1)
  })
})
