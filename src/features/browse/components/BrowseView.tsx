import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native'
import { FlashList, type FlashListProps, type FlashListRef } from '@shopify/flash-list'
import { useIsFocused } from 'expo-router'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { OfflineBar } from '../../../components/states/OfflineBar'
import { Colors } from '../../../constants/colors'
import { SECTION_NAMES } from '../../../constants/sectionNames'
import { whiteBarSpace } from '../../../constants/whiteBar'
import { useIsOnline } from '../../../hooks/useIsOnline'
import { useRetryOnline } from '../../../hooks/useRetryOnline'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { countAr } from '../../../utils/countAr'
import { BROWSE_TEXTS as T } from '../browseTexts'
import { BROWSE } from '../browseTokens'
import { useBrowseList } from '../hooks/useBrowseList'
import { useBrowseRefresh } from '../hooks/useBrowseRefresh'
import { useBrowseScroll } from '../hooks/useBrowseScroll'
import type { BrowsePageState } from '../hooks/useBrowseState'
import { useScrollHint } from '../hooks/useScrollHint'
import { activeKeys } from '../model/filterRules'
import { isSwitchKey } from '../model/filters'
import { chipsOf, pillsOf, type Pill } from '../model/pills'
import type { BrowseSection } from '../model/section'
import { BrowseCard } from './BrowseCard'
import { BrowseTop } from './BrowseTop'
import { ScrollHint } from './ScrollHint'
import { BrowseFooter } from './foot/BrowseFooter'
import { FilterButton } from './header/FilterButton'
import { PinnedHeader, StatusBarGround } from './header/PinnedHeader'
import { QuickPills } from './header/QuickPills'
import { SearchField } from './header/SearchField'
import { BrowseSheets, type BrowseSheetsHandle } from './sheets/BrowseSheets'
import type { SheetView } from './sheets/sheetParts'
import { NoAds } from './states/NoAds'

type AdsListProps = FlashListProps<UnifiedCardItem> & { ref?: React.Ref<FlashListRef<UnifiedCardItem>> }
/** Named with its row, because an animated copy forgets what the list holds. */
const AdsList: React.ComponentType<AdsListProps> = FlashList
const AnimatedAdsList = Animated.createAnimatedComponent(AdsList)

const PULL_COLORS = [Colors.primaryStrong]
const keyOf = ({ id }: UnifiedCardItem) => id
const renderAd = ({ item }: { item: UnifiedCardItem }) => <BrowseCard item={item} />

function countLabel(total: number | null, { countWords }: BrowseSection): string | null {
  if (total === null) return null
  return total === 0 ? T.noResults : countAr(total, countWords)
}

interface BrowseViewProps {
  section: BrowseSection
  /** What the reader asked for, and how to ask for something else. */
  page: BrowsePageState
  onBack: () => void
  /** The bar under the page. */
  bottomBar: React.ReactNode
}

/** A section's page. What the section is stands in its own description; this draws any of them. */
export function BrowseView({ section, page: { state, asked, actions }, onBack, bottomBar }: BrowseViewProps) {
  const insets = useSafeAreaInsets()
  const isFocused = useIsFocused()
  const isOnline = useIsOnline()
  const { height: screenHeight } = useWindowDimensions()
  const listRef = useRef<FlashListRef<UnifiedCardItem>>(null)
  const sheets = useRef<BrowseSheetsHandle>(null)

  const lists = section.useOptions(state.filters)
  const list = useBrowseList(useMemo(() => section.request(asked), [section, asked]))
  const { items, total, errorKind, isStale, isMoreFailed, refetch, retryMore } = list
  const { values, onScroll, onHeadLayout, onResultsLayout, scrollToTop, showResults } = useBrowseScroll(listRef)
  const hint = useScrollHint({ isReady: isFocused && items.length > 0 && !errorKind, scrollY: values.scrollY })
  const { refreshing, onRefresh } = useBrowseRefresh(list.refresh, isOnline)
  const retry = useCallback(() => void refetch(), [refetch])
  useRetryOnline(isOnline, () => {
    if (isMoreFailed) retryMore()
    else if (errorKind || isStale) retry()
  })

  const shownFor = useRef(asked)
  useEffect(() => {
    if (shownFor.current === asked) return
    shownFor.current = asked
    showResults()
  }, [asked, showResults])

  const openSheet = useCallback((view: SheetView) => sheets.current?.open(view), [])
  const openPill = useCallback(
    (key: Pill['key']) => {
      if (key === 'governorate') openSheet({ kind: 'place', governorate: null })
      else if (key !== 'sort' && isSwitchKey(key)) actions.toggleFilter(key, true)
      else openSheet({ kind: 'quick', key })
    },
    [openSheet, actions],
  )
  const clearPill = useCallback(
    (key: Pill['key']) => (key === 'sort' ? actions.setSort(null) : actions.setFilter(key, undefined)),
    [actions],
  )
  const chips = useMemo(() => chipsOf(section, lists, state), [section, lists, state])
  const pills = useMemo(() => pillsOf(section, lists, state), [section, lists, state])

  const filterCount = activeKeys(state.filters).length
  const isSectionEmpty = total === 0 && filterCount === 0 && asked.text === ''
  const fullShare = useSharedValue(1)
  const headerShare = errorKind ? fullShare : values.header

  return (
    <View style={[s.page, { paddingTop: insets.top }]} testID={`browse-${section.id}`} onTouchStart={hint.end}>
      {!isOnline && items.length > 0 && <OfflineBar testID="browse-offline" text={T.offlineBar} />}
      <View style={s.fill}>
        <Animated.View style={[s.fill, hint.pageStyle]} testID="browse-body">
          <AnimatedAdsList
            ref={listRef}
            testID="browse-list"
            data={items}
            renderItem={renderAd}
            keyExtractor={keyOf}
            ListHeaderComponent={
              errorKind ? null : (
                <BrowseTop
                  section={section}
                  state={state}
                  lists={lists}
                  chips={chips}
                  actions={actions}
                  scroll={values}
                  isPageOpen={isFocused}
                  isRefreshing={refreshing}
                  count={countLabel(total, section)}
                  isSectionEmpty={isSectionEmpty}
                  isStale={isStale}
                  isRetrying={list.isRefetching}
                  onRetry={retry}
                  onBack={onBack}
                  onOpenSheet={openSheet}
                  onHeadLayout={onHeadLayout}
                  onResultsLayout={onResultsLayout}
                />
              )
            }
            ListEmptyComponent={
              <NoAds
                errorKind={errorKind}
                total={total}
                section={section}
                isSectionEmpty={isSectionEmpty}
                text={asked.text}
                hasFilters={filterCount > 0}
                actions={actions}
                onRetry={retry}
                onRefresh={onRefresh}
              />
            }
            ListFooterComponent={items.length > 0 ? <BrowseFooter list={list} section={section} onBackToTop={scrollToTop} /> : null}
            {...hint.measures}
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingBottom: whiteBarSpace(insets.bottom) }}
            onEndReached={list.loadMore}
            onEndReachedThreshold={BROWSE.loadMoreAt / screenHeight}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={errorKind ? Colors.primaryStrong : Colors.transparent}
                colors={PULL_COLORS}
              />
            }
          />
        </Animated.View>
        {!errorKind && <QuickPills pills={pills} isShown={values.quickShown} onOpen={openPill} onClear={clearPill} />}
        <PinnedHeader share={headerShare} onBack={onBack}>
          <SearchField
            testID="browse-pinned-search"
            look="pill"
            text={state.text}
            placeholder={T.searchIn(SECTION_NAMES[section.id])}
            onChange={actions.setText}
          />
          <FilterButton
            testID="browse-pinned-filters"
            count={filterCount}
            look="round"
            onPress={() => openSheet({ kind: 'filters' })}
          />
        </PinnedHeader>
      </View>
      <StatusBarGround share={headerShare} height={insets.top} />
      <ScrollHint isShown={hint.isArrowShown} />
      {bottomBar}
      <BrowseSheets ref={sheets} section={section} state={state} lists={lists} actions={actions} />
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1 },
  // The pinned header and the quick filters wait above the edge, out of sight.
  fill: { flex: 1, overflow: 'hidden' },
})
