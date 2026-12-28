import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native'
import { FlashList, type FlashListProps, type FlashListRef } from '@shopify/flash-list'
import { useIsFocused } from 'expo-router'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { OfflineBar } from '../../../components/states/OfflineBar'
import { Colors } from '../../../constants/colors'
import { whiteBarSpace } from '../../../constants/whiteBar'
import { useIsOnline } from '../../../hooks/useIsOnline'
import { useRetryOnline } from '../../../hooks/useRetryOnline'
import { countAr } from '../../../utils/countAr'
import { BROWSE_TEXTS as T } from '../browseTexts'
import { BROWSE } from '../browseTokens'
import { useBrowseList } from '../hooks/useBrowseList'
import { useBrowseRefresh } from '../hooks/useBrowseRefresh'
import { useBrowseScroll, type BrowseScrollValues } from '../hooks/useBrowseScroll'
import type { BrowsePageState } from '../hooks/useBrowseState'
import { useScrollHint } from '../hooks/useScrollHint'
import { activeKeys } from '../model/filterRules'
import { isSwitchKey } from '../model/filters'
import { chipsOf, pillsOf, type Pill } from '../model/pills'
import type { BrowseRow, BrowseSection } from '../model/section'
import { BrowseCard } from './BrowseCard'
import { BrowseTop } from './BrowseTop'
import { ScrollHint } from './ScrollHint'
import { BrowseFooter } from './foot/BrowseFooter'
import { FilterButton } from './header/FilterButton'
import { PinnedHeader, StatusBarGround } from './header/PinnedHeader'
import { QuickPills, type LeadPill } from './header/QuickPills'
import { SearchField } from './header/SearchField'
import { BrowseSheets, type BrowseSheetsHandle } from './sheets/BrowseSheets'
import type { SheetView } from './sheets/sheetParts'
import { NoAds } from './states/NoAds'

type AdsListProps = FlashListProps<BrowseRow> & { ref?: React.Ref<FlashListRef<BrowseRow>> }
/** Named with its row, because an animated copy forgets what the list holds. */
const AdsList: React.ComponentType<AdsListProps> = FlashList
const AnimatedAdsList = Animated.createAnimatedComponent(AdsList)

const PULL_COLORS = [Colors.primaryStrong]
const keyOf = ({ id }: BrowseRow) => id

function countLabel(total: number | null, { countWords }: BrowseSection): string | null {
  if (total === null) return null
  return total === 0 ? T.noResults : countAr(total, countWords)
}

/** Which of the page's two searches. */
export type SearchPlace = 'head' | 'pinned'

interface BrowseViewProps {
  section: BrowseSection
  /** What the reader asked for, and how to ask for something else. */
  page: BrowsePageState
  title: string
  searchPlaceholder: string
  /** None on a page that nothing led to. */
  onBack?: () => void
  /** The bar under the page, where the app's own is not there. */
  bottomBar?: React.ReactNode
  /** What stands under the page's search, and before the quick filters. */
  underSearch?: React.ReactNode
  quickLead?: LeadPill
  /** Stands over the page, under whichever search is being written in. */
  overlay?: (scroll: BrowseScrollValues) => React.ReactNode
  onSearchFocus?: (place: SearchPlace | null) => void
}

/** A section's page. What the section is stands in its own description; this draws any of them. */
export function BrowseView(props: BrowseViewProps) {
  const { section, page: { state, asked, actions }, onBack, searchPlaceholder, onSearchFocus } = props
  const insets = useSafeAreaInsets()
  const isFocused = useIsFocused()
  const isOnline = useIsOnline()
  const { height: screenHeight } = useWindowDimensions()
  const listRef = useRef<FlashListRef<BrowseRow>>(null)
  const sheets = useRef<BrowseSheetsHandle>(null)

  const lists = section.useOptions(state.filters)
  const list = useBrowseList(useMemo(() => section.request(asked), [section, asked]))
  const { items, total, errorKind, isStale, isMoreFailed, refetch, retryMore } = list
  const scroll = useBrowseScroll(listRef)
  const { values, onScroll, scrollToTop, showResults } = scroll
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

  const { Peek } = section
  const renderRow = useCallback(
    ({ item }: { item: BrowseRow }) => ('peek' in item ? (Peek ? <Peek row={item} /> : null) : <BrowseCard item={item} />),
    [Peek],
  )
  const focusHead = useCallback((isFocused: boolean) => onSearchFocus?.(isFocused ? 'head' : null), [onSearchFocus])
  const focusPinned = useCallback((isFocused: boolean) => onSearchFocus?.(isFocused ? 'pinned' : null), [onSearchFocus])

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

  // The sheet counts the ads of the words that were asked for, which a page may hold back until they are sent.
  const inSheets = useMemo(() => ({ ...state, text: asked.text }), [state, asked.text])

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
            renderItem={renderRow}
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
                  title={props.title}
                  searchPlaceholder={searchPlaceholder}
                  underSearch={props.underSearch}
                  onSearchFocus={focusHead}
                  onOpenSheet={openSheet}
                  onHeadLayout={scroll.onHeadLayout}
                  onSearchLayout={scroll.onSearchLayout}
                  onResultsLayout={scroll.onResultsLayout}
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
        {!errorKind && (
          <QuickPills pills={pills} isShown={values.quickShown} onOpen={openPill} onClear={clearPill} lead={props.quickLead} />
        )}
        <PinnedHeader share={headerShare} onBack={onBack}>
          <SearchField
            testID="browse-pinned-search"
            look="pill"
            text={state.text}
            placeholder={searchPlaceholder}
            onChange={actions.setText}
            onSubmit={() => actions.submitText(state.text)}
            onFocusChange={focusPinned}
          />
          <FilterButton
            testID="browse-pinned-filters"
            count={filterCount}
            look="round"
            onPress={() => openSheet({ kind: 'filters' })}
          />
        </PinnedHeader>
        {props.overlay?.(values)}
      </View>
      <StatusBarGround share={headerShare} height={insets.top} />
      <ScrollHint isShown={hint.isArrowShown} />
      {props.bottomBar}
      <BrowseSheets ref={sheets} section={section} state={inSheets} lists={lists} actions={actions} />
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1 },
  // The pinned header and the quick filters wait above the edge, out of sight.
  fill: { flex: 1, overflow: 'hidden' },
})
