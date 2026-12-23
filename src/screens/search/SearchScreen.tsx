import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SectionList,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  Pressable,
  Keyboard,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { whiteBarSpace } from '../../constants/whiteBar'
import { SkeletonCard } from '../../components/ui/SkeletonCard'
import { StaleDataBanner } from '../../components/listing-detail/StaleDataBanner'
import { useSearchLogic, type SearchSection } from '../../hooks/useSearchLogic'
import { getListErrorProps } from '../../utils/getListErrorProps'
import { ModalToastHost } from '../../components/ui/ModalToastHost'
import { toastService } from '../../store/toastStore'
import { SearchHeaderBar } from './components/SearchHeaderBar'
import { SearchCategoryTabs } from './components/SearchCategoryTabs'
import { SearchActiveFiltersBar } from './components/SearchActiveFiltersBar'
import { SearchInitialState } from './components/SearchInitialState'
import { SearchAutocompleteList } from './components/SearchAutocompleteList'
import { SearchCardDispatcher } from './components/SearchCardDispatcher'
import { SearchEmptyState } from './components/SearchEmptyState'
import { SortBy } from '../../api/search'
import { ALL_SEARCH_TAB_ID, SEARCH_TYPES, searchHitKey, type SearchHit } from './searchTypes'
import type { SearchChipKey } from './searchActiveChips'

/** Copy of the reset confirmation (D-451 §5), shown through the shared decision toast. */
export const RESET_SEARCH_CONFIRM = {
  title: 'مسح البحث والفلاتر؟',
  message: 'سيتم مسح النص والتصنيف وكل الفلاتر المطبقة.',
  confirmLabel: 'مسح',
  cancelLabel: 'إلغاء',
} as const

export const SEARCH_SORT_OPTIONS: { id: SortBy; label: string }[] = [
  { id: 'newest', label: 'الأحدث أولاً' },
  { id: 'price:asc', label: 'الأقل سعراً' },
  { id: 'price:desc', label: 'الأعلى سعراً' },
]

export function SearchScreen() {
  const insets = useSafeAreaInsets()
  const listContent = [s.listContent, { paddingBottom: whiteBarSpace(insets.bottom) }]
  const {
    query,
    setQuery,
    category,
    setCategory,
    sortBy,
    setSortBy,
    minPrice,
    maxPrice,
    condition,
    dealType,
    availableNow,
    governorateId,
    wilayaId,
    activeChips,
    activeFiltersCount,
    hasActiveCriteria,
    isSectionsView,
    sections,
    autocompleteSuggestions,
    isFetchingAutocomplete,
    isAutocompleteError,
    autocompleteError,
    refetchAutocomplete,
    isRefetchingAutocomplete,
    results,
    totalResultsCount,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    searchHistory,
    removeSearch,
    clearHistory,
    submitSearch,
    clearQuery,
    clearAllFilters,
    removeSingleFilter,
  } = useSearchLogic()

  const [sortModalVisible, setSortModalVisible] = useState(false)
  const currentSortLabel = SEARCH_SORT_OPTIONS.find(o => o.id === sortBy)?.label || 'الأحدث أولاً'

  // Suggestions are shown ONLY while the user is typing (D-451 §3, replaces D-448):
  // closed on pick / submit / history or trending pick / clear / reset, reopened only by an edit.
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(true)

  // A `q` arriving by navigation never reopens the list.
  const { q: navQuery } = useLocalSearchParams<{ q?: string }>()
  useEffect(() => {
    setSuggestionsDismissed(true)
  }, [navQuery])

  const closeSuggestions = useCallback(() => {
    setSuggestionsDismissed(true)
    Keyboard.dismiss()
  }, [])

  const handleChangeText = useCallback((text: string) => {
    setSuggestionsDismissed(false)
    setQuery(text)
  }, [setQuery])

  const handleOpenFilters = () => {
    router.push({
      pathname: '/(modals)/filters',
      params: {
        category,
        q: query,
        minPrice: minPrice !== undefined ? String(minPrice) : '',
        maxPrice: maxPrice !== undefined ? String(maxPrice) : '',
        condition: condition || 'ALL',
        dealType: dealType || 'ALL',
        availableNow: availableNow ? 'true' : '',
        governorateId: governorateId !== undefined ? String(governorateId) : '',
        wilayaId: wilayaId !== undefined ? String(wilayaId) : '',
      },
    })
  }

  const handleSelectAutocomplete = (term: string) => {
    closeSuggestions()
    setQuery(term)
    submitSearch(term)
  }

  const handleSubmit = () => {
    closeSuggestions()
    submitSearch()
  }

  const handleClearQuery = () => {
    setSuggestionsDismissed(true)
    clearQuery()
  }

  // Reset of text + category + filters asks first through the shared decision toast (D-451 §5).
  const confirmResetSearch = () => {
    toastService.confirm({
      ...RESET_SEARCH_CONFIRM,
      intent: 'danger',
      onConfirm: () => {
        setSuggestionsDismissed(true)
        clearAllFilters()
      },
    })
  }

  const handleRemoveChip = (key: SearchChipKey) => {
    if (key === 'category') {
      setCategory(ALL_SEARCH_TAB_ID)
      return
    }
    removeSingleFilter(key)
  }

  const showSuggestions =
    query.trim().length >= 2 &&
    !suggestionsDismissed &&
    (autocompleteSuggestions.length > 0 || isFetchingAutocomplete || isAutocompleteError)

  const renderResultsHeader = () => {
    return (
      <View style={s.resultsHeader}>
        <Text style={s.resultsCountText}>
          تم العثور على {totalResultsCount} نتيجة
        </Text>
        <TouchableOpacity
          style={s.sortBtn}
          onPress={() => setSortModalVisible(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="swap-vertical" size={14} color={Colors.primary} />
          <Text style={s.sortBtnText}>{currentSortLabel}</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const renderContent = () => {
    // 1. Initial Discovery State (No query or filters)
    if (!hasActiveCriteria) {
      return (
        <SearchInitialState
          searchHistory={searchHistory}
          onSelectTerm={(term) => {
            closeSuggestions()
            setQuery(term)
            submitSearch(term)
          }}
          onRemoveHistoryItem={removeSearch}
          onClearHistory={clearHistory}
          onSelectCategory={(cat) => setCategory(cat)}
        />
      )
    }

    const hasDisplayResults = isSectionsView ? sections.length > 0 : results.length > 0

    // 2. Loading State
    if (isLoading && !hasDisplayResults) {
      return (
        <View style={s.loadingContainer}>
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={s.skeletonWrapper}>
              <SkeletonCard />
            </View>
          ))}
        </View>
      )
    }

    // 3. Error State (no cached results)
    if (isError && !hasDisplayResults) {
      const errorProps = getListErrorProps(error, 'حدث خطأ أثناء تحميل نتائج البحث')
      return (
        <View style={s.errorContainer} testID="search-results-error">
          <Ionicons
            name={errorProps.icon as keyof typeof Ionicons.glyphMap}
            size={40}
            color={errorProps.iconColor}
          />
          <Text style={s.errorTitle}>{errorProps.title}</Text>
          <Text style={s.errorSubtitle}>{errorProps.subtitle}</Text>
          <TouchableOpacity
            testID="search-results-retry-btn"
            style={s.retryBtn}
            onPress={() => refetch()}
            disabled={isRefetching}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={errorProps.actionLabel}
          >
            {isRefetching ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <Text style={s.retryBtnText}>{errorProps.actionLabel}</Text>
            )}
          </TouchableOpacity>
        </View>
      )
    }

    // 4. Empty Results State
    if (!hasDisplayResults) {
      return <SearchEmptyState onClearFilters={confirmResetSearch} />
    }

    // 5a. Sections Results («الكل» tab)
    if (isSectionsView) {
      return (
        <>
          {isError ? (
            <View style={s.staleWrap} testID="search-results-stale">
              <StaleDataBanner onRetry={() => refetch()} isRefetching={isRefetching} />
            </View>
          ) : null}
          <SectionList<SearchHit, SearchSection>
            testID="search-sections-list"
            sections={sections}
            keyExtractor={(item) => searchHitKey(item)}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section }) => (
              <View style={s.sectionHeader} testID={`search-section-header-${section.entityType}`}>
                <Text style={s.sectionTitle}>
                  {`${section.title} (${section.total})`}
                </Text>
                <TouchableOpacity
                  testID={`search-section-view-all-${section.entityType}`}
                  style={s.sectionViewAllBtn}
                  onPress={() => setCategory(SEARCH_TYPES[section.entityType].tabId)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`عرض الكل في ${section.title}`}
                >
                  <Text style={s.sectionViewAllText}>عرض الكل</Text>
                  <Ionicons name="chevron-back" size={14} color={Colors.primaryText} />
                </TouchableOpacity>
              </View>
            )}
            renderItem={({ item }) => (
              <View style={s.cardWrapper}>
                <SearchCardDispatcher item={item} hideSeller />
              </View>
            )}
            ListHeaderComponent={renderResultsHeader}
            contentContainerStyle={listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        </>
      )
    }

    // 5b. Single-Vertical Results List (preserves stale results + StaleDataBanner on refetch error)
    return (
      <>
        {isError ? (
          <View style={s.staleWrap} testID="search-results-stale">
            <StaleDataBanner onRetry={() => refetch()} isRefetching={isRefetching} />
          </View>
        ) : null}
        <FlatList
          data={results}
          keyExtractor={(item) => searchHitKey(item)}
          renderItem={({ item }) => (
            <View style={s.cardWrapper}>
              <SearchCardDispatcher item={item} hideSeller />
            </View>
          )}
          ListHeaderComponent={renderResultsHeader}
          contentContainerStyle={listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage()
            }
          }}
          onEndReachedThreshold={0.5}
          windowSize={5}
          maxToRenderPerBatch={6}
          removeClippedSubviews={true}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={s.footerLoading}>
                <ActivityIndicator size="small" color={Colors.primary} />
              </View>
            ) : undefined
          }
        />
      </>
    )
  }

  return (
    <View style={s.root}>
      {/* ── Search Bar Header ── */}
      <SearchHeaderBar
        query={query}
        onChangeText={handleChangeText}
        onSubmit={handleSubmit}
        onClear={handleClearQuery}
        activeFiltersCount={activeFiltersCount}
        onOpenFilters={handleOpenFilters}
      />

      {/* ── Category Entity Tabs ── */}
      <SearchCategoryTabs
        selectedCategory={category}
        onSelectCategory={setCategory}
      />

      {/* ── Active Filters Badges Bar ── */}
      <SearchActiveFiltersBar
        chips={activeChips}
        onRemoveFilter={handleRemoveChip}
        onClearAll={confirmResetSearch}
      />

      {/* ── Main Dynamic Content ── */}
      <View style={s.mainBody}>
        {renderContent()}

        {/* ── Autocomplete Suggestions Dropdown (Floats over content) ── */}
        {showSuggestions && (
          <View style={s.autocompleteOverlay}>
            <SearchAutocompleteList
              suggestions={autocompleteSuggestions}
              onSelectSuggestion={handleSelectAutocomplete}
              isLoading={isFetchingAutocomplete && autocompleteSuggestions.length === 0}
              isError={isAutocompleteError}
              error={autocompleteError}
              onRetry={refetchAutocomplete}
              isRetrying={isRefetchingAutocomplete}
            />
          </View>
        )}
      </View>

      {/* ── Sort Selection Modal ── */}
      <Modal
        visible={sortModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSortModalVisible(false)}
      >
        <Pressable style={s.modalBackdrop} onPress={() => setSortModalVisible(false)}>
          <View style={s.sortModalContent}>
            <Text style={s.sortModalTitle}>ترتيب نتائج البحث</Text>
            {SEARCH_SORT_OPTIONS.map((opt) => {
              const isSelected = sortBy === opt.id
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[s.sortOptionRow, isSelected && s.sortOptionSelected]}
                  onPress={() => {
                    setSortBy(opt.id)
                    setSortModalVisible(false)
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[s.sortOptionText, isSelected && s.sortOptionTextSelected]}>
                    {opt.label}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              )
            })}
          </View>
        </Pressable>
        {sortModalVisible && <ModalToastHost />}
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.slateSurface,
  },
  mainBody: {
    flex: 1,
    position: 'relative',
  },
  autocompleteOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    elevation: 8,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 6,
  },
  resultsCountText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.text,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryTintBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorderLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  sortBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primaryText,
  },
  listContent: {
    paddingHorizontal: Spacing.space4,
    paddingTop: Spacing.space2,
  },
  cardWrapper: {
    width: '100%',
    marginBottom: Spacing.space4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.space3,
    paddingBottom: Spacing.space2,
  },
  sectionTitle: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: 22,
    color: Colors.text,
    ...RTLText,
  },
  sectionViewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 44,
    paddingHorizontal: Spacing.space2,
  },
  sectionViewAllText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.primaryText,
  },
  loadingContainer: {
    padding: Spacing.space4,
    gap: Spacing.space4,
  },
  skeletonWrapper: {
    width: '100%',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.space6,
    marginTop: 60,
    gap: 10,
  },
  errorTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 15,
    lineHeight: 20,
    color: Colors.text,
    textAlign: 'center',
  },
  errorSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 10,
  },
  retryBtn: {
    backgroundColor: Colors.primaryStrong,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.lg,
  },
  retryBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.white,
  },
  staleWrap: {
    paddingHorizontal: Spacing.space4,
    paddingTop: Spacing.space2,
  },
  footerLoading: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.scrimDark45,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sortModalContent: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: 20,
    gap: 12,
  },
  sortModalTitle: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: 22,
    color: Colors.text,
    textAlign: 'right',
    marginBottom: 4,
  },
  sortOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: Radius.lg,
    backgroundColor: Colors.slateSurface,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
  },
  sortOptionSelected: {
    backgroundColor: Colors.primaryTintBg,
    borderColor: Colors.primary,
  },
  sortOptionText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.text,
  },
  sortOptionTextSelected: {
    fontFamily: 'Almarai_700Bold',
    color: Colors.primaryText,
  },
})
