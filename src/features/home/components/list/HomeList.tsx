import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { Platform, RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native'
import { FlashList, type FlashListRef } from '@shopify/flash-list'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../../../constants/colors'
import type { HomeCategory } from '../../../../constants/homeCategories'
import { whiteBarSpace } from '../../../../constants/whiteBar'
import { useOptionalNavVisibility } from '../../../../context/NavVisibilityContext'
import { showNav } from '../../../../hooks/useScrollAwareNav'
import { useAuthStore } from '../../../../store/authStore'
import { useHomeRemovedStore } from '../../../../store/homeRemovedStore'
import type { HomeFeedSection } from '../../api/homeFeedTypes'
import { useFeedImpressions } from '../../events/useFeedImpressions'
import { HomeImpressionsContext } from '../../events/useSliderImpressions'
import { HOME } from '../../homeTokens'
import type { HomePlace } from '../../hooks/homeFirstPage'
import { useHomeFeed } from '../../hooks/useHomeFeed'
import { useHomeModules } from '../../hooks/useHomeModules'
import { useHomeRefresh } from '../../hooks/useHomeRefresh'
import { useHomeRows } from '../../hooks/useHomeRows'
import { useHomeScroll } from '../../hooks/useHomeScroll'
import { useIsOnline } from '../../hooks/useIsOnline'
import { useNewAdsCount } from '../../hooks/useNewAdsCount'
import { useRetryOnline } from '../../hooks/useRetryOnline'
import { getHomeRowKey, getHomeRowType, type HomeRow } from '../../utils/buildHomeRows'
import { QuickPicksMotion } from '../blocks/QuickPicksMotion'
import { HomeFeedEnd } from '../states/HomeFeedEnd'
import { OfflineBar } from '../states/OfflineBar'
import { HomeRowContext, renderHomeRow } from './HomeRow'
import { NewAdsPill, NewAdsRoom } from './NewAdsPill'
import { PullCircle } from './PullCircle'
import { StickyCategoryBar } from './StickyCategoryBar'
import { StickyFiltersBar } from './StickyFiltersBar'

/** The iPhone draws its own circle in the room of a pull; Android's circle takes the app's colour. */
const IS_IOS = Platform.OS === 'ios'
const PULL_COLORS = [Colors.primaryStrong]

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as unknown as typeof FlashList

export interface HomeListHandle {
  /** The home tab was tapped on the home: up to the top, or a fresh page when already there. */
  goHome: () => void
}

export interface HomeListProps {
  ref?: React.Ref<HomeListHandle>
  section: HomeFeedSection
  onSelectSection: (section: HomeFeedSection) => void
  /** Where the home is for; no listing is asked for until it is known. */
  place: HomePlace
  /** Reads the place again before a refresh, when the home follows the phone. */
  refreshPlace: () => Promise<HomePlace>
  /** The home is the screen in front: only then does it check for new ads. */
  focused: boolean
  onOpenCategory: (category: HomeCategory) => void
  onAddListing: () => void
  onSignIn: () => void
  /** The page's top; it scrolls away with the ads. */
  header: React.ReactElement
  /** What stands between the header and the ads. */
  top: React.ReactElement
}

/**
 * The home's one list and the bars that stick over it. The header, the parts and the
 * filters stand above the feed and stay there while a section of it loads, fails or is empty.
 * Only the header stands while the page's first ads come, or once they failed.
 */
export function HomeList({
  ref,
  section,
  onSelectSection,
  place,
  refreshPlace,
  focused,
  onOpenCategory,
  onAddListing,
  onSignIn,
  header,
  top,
}: HomeListProps) {
  const nav = useOptionalNavVisibility()
  const bottomSpace = whiteBarSpace(useSafeAreaInsets().bottom)
  const { height: windowHeight } = useWindowDimensions()
  const listRef = useRef<FlashListRef<HomeRow>>(null)
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const removedKeys = useHomeRemovedStore((s) => s.keys)
  const isOnline = useIsOnline()

  const feed = useHomeFeed({ section, place, removedKeys })
  const moduleRows = useHomeModules({ place, removedKeys })
  const newAds = useNewAdsCount({ section, since: feed.since, enabled: focused && isOnline })
  useRetryOnline(isOnline, feed)

  const isBare = section === 'all' && (feed.isInitialLoading || feed.isInitialError)
  const rows = useHomeRows({ feed, moduleRows, removedKeys, isBare })

  const getList = useCallback(() => listRef.current, [])
  const { impressions, onMoveStart, onRest } = useFeedImpressions({
    getList,
    rows,
    sessionId: feed.sessionId,
    droppedItems: feed.droppedItems,
  })
  const scroll = useHomeScroll({ listRef, rows, section, bottomSpace, loadPrevious: feed.loadPrevious, onMoveStart, onRest })

  // Another section, or a new page one in this one, starts with the bottom bar on screen.
  const hasAds = feed.rows.length > 0
  useEffect(() => {
    if (nav) showNav(nav)
  }, [nav, section, feed.since, hasAds])

  const { refresh, isRefreshing } = useHomeRefresh({ section, isOnline, refreshPlace })
  const { scrollToTop, isAtTop, holdPlace, startAtFirstAd, scrollToFirstAd } = scroll
  const showNewAds = useCallback(() => {
    scrollToTop()
    void refresh()
  }, [scrollToTop, refresh])
  useImperativeHandle(ref, () => ({ goHome: () => (isAtTop() ? void refresh() : scrollToTop()) }), [isAtTop, refresh, scrollToTop])

  const selectInPage = useCallback(
    (next: HomeFeedSection) => {
      if (next === section) return
      holdPlace()
      onSelectSection(next)
    },
    [section, holdPlace, onSelectSection],
  )
  const selectInBar = useCallback(
    (next: HomeFeedSection) => {
      if (next === section) return scrollToFirstAd()
      startAtFirstAd()
      selectInPage(next)
    },
    [section, scrollToFirstAd, startAtFirstAd, selectInPage],
  )

  const rowState = useMemo(
    () => ({ section, onSelectSection: selectInPage, isGapError: feed.isPreviousError, retryGap: feed.loadPrevious }),
    [section, selectInPage, feed.isPreviousError, feed.loadPrevious],
  )

  const hasNewAds = newAds.count > 0
  // The same element while nothing in it changed, so the list does not draw its top again.
  const { scrollY, onHeaderLayout } = scroll
  const listHeader = useMemo(
    () => (
      <View style={s.top} onLayout={onHeaderLayout} testID="home-list-top">
        {IS_IOS && <PullCircle scrollY={scrollY} isRefreshing={isRefreshing} />}
        {header}
        <NewAdsRoom isOpen={hasNewAds} scrollY={scrollY} />
        {isBare ? null : top}
      </View>
    ),
    [header, top, isBare, hasNewAds, isRefreshing, scrollY, onHeaderLayout],
  )

  const footerStyle = useAnimatedStyle(() => ({ minHeight: scroll.footerRoom.value }))
  return (
    <>
      {!isOnline && hasAds && <OfflineBar />}
      <View style={[s.fill, isBare && feed.isInitialError && s.failed]} testID="home-list">
        <HomeImpressionsContext.Provider value={impressions}>
          <HomeRowContext.Provider value={rowState}>
            <QuickPicksMotion areShown={scroll.picksShown} isPageOpen={focused}>
              <AnimatedFlashList
                ref={listRef}
                data={rows}
                renderItem={renderHomeRow}
                keyExtractor={getHomeRowKey}
                getItemType={getHomeRowType}
                ListHeaderComponent={listHeader}
                ListFooterComponent={
                  <Animated.View style={footerStyle} testID="home-list-footer">
                    <HomeFeedEnd
                      feed={feed}
                      section={section}
                      isBare={isBare}
                      isLoggedIn={isLoggedIn}
                      onAddListing={onAddListing}
                      onSignIn={onSignIn}
                      onBackToTop={scrollToTop}
                    />
                  </Animated.View>
                }
                onScroll={scroll.onScroll}
                scrollEventThrottle={16}
                onCommitLayoutEffect={scroll.measureRows}
                contentContainerStyle={{ paddingBottom: bottomSpace }}
                onEndReached={feed.loadMore}
                onEndReachedThreshold={HOME.loadMoreAt / windowHeight}
                refreshControl={
                  <RefreshControl
                    refreshing={isRefreshing}
                    onRefresh={refresh}
                    tintColor={Colors.transparent}
                    colors={PULL_COLORS}
                  />
                }
              />
            </QuickPicksMotion>
          </HomeRowContext.Provider>
        </HomeImpressionsContext.Provider>
        <NewAdsPill count={newAds.count} capped={newAds.capped} onPress={showNewAds} />
        <StickyCategoryBar isShown={scroll.categoriesShown} onOpen={onOpenCategory} />
        <StickyFiltersBar isShown={scroll.filtersShown} selected={section} onSelect={selectInBar} />
      </View>
    </>
  )
}

const s = StyleSheet.create({
  // The bars wait above the page's top edge, out of sight.
  fill: { flex: 1, overflow: 'hidden', backgroundColor: Colors.surface },
  failed: { backgroundColor: Colors.cardSoftSurface },
  top: { backgroundColor: Colors.surface },
})
