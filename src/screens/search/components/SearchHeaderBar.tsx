import React from 'react'
import { StyleSheet } from 'react-native'
import { BrowseHeader } from '../../../components/ui/BrowseHeader'
import { type GlassSupport } from '../../../components/navigation/glassSupport'
import { InputTypography } from '../../../constants/typography'

export const SEARCH_HEADER_PLACEHOLDER = 'ابحث عن سيارات، معدات، قطع غيار...'

interface SearchHeaderBarProps {
  query: string
  onChangeText: (text: string) => void
  onSubmit: () => void
  onClear: () => void
  activeFiltersCount: number
  onOpenFilters: () => void
  support?: GlassSupport
}

/**
 * SearchHeaderBar
 * The search tab header IS the browse pages' header (BrowseHeader, D-451 §1): same glass,
 * same search pill and same filter button + badge. Differences, all passed as props:
 * - no back button (the search tab is a root tab),
 * - larger input text,
 * - clear (x) runs the screen's clearQuery, autocorrect off for product names.
 */
export const SearchHeaderBar = React.memo(function SearchHeaderBar({
  query,
  onChangeText,
  onSubmit,
  onClear,
  activeFiltersCount,
  onOpenFilters,
  support,
}: SearchHeaderBarProps) {
  return (
    <BrowseHeader
      searchQuery={query}
      onSearchChange={onChangeText}
      onSubmitSearch={onSubmit}
      onClearSearch={onClear}
      searchPlaceholder={SEARCH_HEADER_PLACEHOLDER}
      activeFiltersCount={activeFiltersCount}
      onFilterPress={onOpenFilters}
      glassSupport={support}
      showBack={false}
      searchInputStyle={s.input}
      disableAutoCorrect
    />
  )
})

const s = StyleSheet.create({
  input: {
    ...InputTypography.body.regular,
  },
})
