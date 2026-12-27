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

/** The search tab's header: BrowseHeader with no way back, larger letters, and no autocorrect of the names of products. */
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
