import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native'
import { FlashList, type FlashListRef } from '@shopify/flash-list'
import Animated, { FadeIn, useAnimatedStyle } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CardMotionListProvider } from '../../../../components/ui/motion/CardMotionList'
import { Colors } from '../../../../constants/colors'
import type { HomeCategory } from '../../../../constants/homeCategories'
import { whiteBarSpace } from '../../../../constants/whiteBar'
import { useOptionalNavVisibility } from '../../../../context/NavVisibilityContext'
import { showNav } from '../../../../hooks/useScrollAwareNav'
import { useAuthStore } from '../../../../store/authStore'
import { useHomeRemovedStore } from '../../../../store/homeRemovedStore'
import { useAppReducedMotion } from '../../../../utils/listing-detail/useAppReducedMotion'
import type { HomeFeedLocation, HomeFeedSection } from '../../api/homeFeedTypes'
import { useFeedImpressions } from '../../events/useFeedImpressions'
import { HomeImpressionsContext } from '../../events/useSliderImpressions'
import { HOME } from '../../homeTokens'
import type { HomePlace } from '../../hooks/homeFirstPage'
import { useHomeFeed } from '../../hooks/useHomeFeed'
import { useHomeModules } from '../../hooks/useHomeModules'
import { useHomeScroll } from '../../hooks/useHomeScroll'
import { useIsOnline } from '../../hooks/useIsOnline'
import { useNewAdsCount } from '../../hooks/useNewAdsCount'
import { useRetryOnline } from '../../hooks/useRetryOnline'
import { useServerPlace } from '../../hooks/useServerPlace'
import { useSlowLoad } from '../../hooks/useSlowLoad'
import { HomeMotionProvider } from '../../motion/HomeCardMotion'
import { useEnterRounds } from '../../motion/useEnterRounds'
import { getHomeRowKey, getHomeRowType, placeModuleRows, type HomeRow } from '../../utils/buildHomeRows'
import { prefetchRowPhotos } from '../../utils/prefetchRowPhotos'
import { HomeFeedFooter } from '../HomeFeedFooter'
import { HomeFeedSkeleton } from '../HomeFeedSkeleton'
import { HomeFeedEmptyState, HomeFeedErrorState, HomeOfflineBar } from '../HomeFeedStates'
import { HomeRowContext, renderHomeRow } from './HomeRow'
import { NewAdsPill, NewAdsRoom } from './NewAdsPill'
import { StickyCategoryBar } from './StickyCategoryBar'
import { StickyFiltersBar } from './StickyFiltersBar'

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as unknown as typeof FlashList

/** The loading shape fades in. */
const SKELETON_FADE_MS = 250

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
  onServerLocation: (location: HomeFeedLocation) => void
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
 * The home's one list and the bars that stick over it. The header, the modules and the
 * filters stand above the feed and stay there while a section of it loads, fails or is empty.
 */
export function HomeList({
  ref,
  section,
  onSelectSection,
  place,
  onServerLocation,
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
  const reduceMotion = useAppReducedMotion()
  const listRef = useRef<FlashListRef<HomeRow>>(null)
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const removedKeys = useHomeRemovedStore((s) => s.keys)
  const isOnline = useIsOnline()

  const feed = useHomeFeed({ section, place, removedKeys })
  const ownRow = feed.rows[0]?.type === 'own' ? feed.rows[0] : null
  const modules = useHomeModules({ place, removedKeys, ownKey: ownRow?.item.key })
  const newAds = useNewAdsCount({ section, since: feed.since, enabled: focused && isOnline })
  const isSlow = useSlowLoad(feed.isInitialLoading)
  useServerPlace(feed.location, onServerLocation)
  useRetryOnline(isOnline, feed)

  // The footer draws the end, so the list holds no row for it.
  const rows = useMemo(() => {
    const feedRows = feed.rows[feed.rows.length - 1]?.type === 'end' ? feed.rows.slice(0, -1) : feed.rows
    return placeModuleRows(feedRows, modules.rows)
  }, [feed.rows, modules.rows])
  useEffect(() => prefetchRowPhotos(rows), [rows])

  const getList = useCallback(() => listRef.current, [])
  const { impressions, onMoveStart, onRest } = useFeedImpressions({
    getList,
    rows,
    sessionId: feed.sessionId,
    droppedItems: feed.droppedItems,
  })
  const scroll = useHomeScroll({ listRef, rows, section, bottomSpace, loadPrevious: feed.loadPrevious, onMoveStart, onRest })

  // Another section, or a new page one in this one, starts with the bottom bar on screen.
  const hasRows = feed.rows.length > 0
  useEffect(() => {
    if (nav) showNav(nav)
  }, [nav, section, feed.since, hasRows])

  // The modules come with "all", which is this section's page or is asked for beside it.
  const { refresh: refreshFeed } = feed
  const { refresh: refreshModules } = modules
  const refresh = useCallback(() => {
    void refreshFeed()
    if (section !== 'all') void refreshModules()
  }, [section, refreshFeed, refreshModules])
  const { scrollToTop, isAtTop, holdPlace, startAtFirstAd, scrollToFirstAd } = scroll
  const showNewAds = useCallback(() => {
    scrollToTop()
    refresh()
  }, [scrollToTop, refresh])
  useImperativeHandle(ref, () => ({ goHome: () => (isAtTop() ? refresh() : scrollToTop()) }), [isAtTop, refresh, scrollToTop])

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

  const motion = useEnterRounds(section, feed.isRefreshing, reduceMotion)
  const cardMotion = useMemo(() => ({ reduceMotion }), [reduceMotion])
  const rowState = useMemo(
    () => ({ section, onSelectSection: selectInPage, isGapError: feed.isPreviousError, retryGap: feed.loadPrevious }),
    [section, selectInPage, feed.isPreviousError, feed.loadPrevious],
  )

  const hasNewAds = newAds.count > 0
  const showOfflineBar = !isOnline && hasRows
  // The same element while nothing in it changed, so the list does not draw its top again.
  const { scrollY, onHeaderLayout } = scroll
  const listHeader = useMemo(
    () => (
      <View onLayout={onHeaderLayout} testID="home-list-top">
        {header}
        <NewAdsRoom isOpen={hasNewAds} scrollY={scrollY} />
        {top}
        {showOfflineBar ? <HomeOfflineBar /> : null}
      </View>
    ),
    [header, top, hasNewAds, showOfflineBar, scrollY, onHeaderLayout],
  )

  const footerStyle = useAnimatedStyle(() => ({ minHeight: scroll.footerRoom.value }))
  const feedState = () => {
    if (hasRows) {
      return (
        <HomeFeedFooter
          isFetchingMore={feed.isFetchingMore}
          isMoreError={feed.isMoreError}
          isEnd={!feed.hasMore && feed.rows[feed.rows.length - 1]?.type === 'end'}
          guestLimited={!isLoggedIn && feed.errorKind === 'rate_limited'}
          onRetryMore={feed.retryMore}
          onBackToTop={scrollToTop}
          onSignIn={onSignIn}
        />
      )
    }
    if (feed.isInitialLoading) {
      return (
        <Animated.View entering={FadeIn.duration(SKELETON_FADE_MS)}>
          <HomeFeedSkeleton slow={isSlow} />
        </Animated.View>
      )
    }
    if (feed.isInitialError) return <HomeFeedErrorState kind={feed.errorKind ?? 'server'} onRetry={feed.retry} />
    return feed.isEmpty ? <HomeFeedEmptyState section={section} onAddListing={onAddListing} /> : null
  }

  return (
    <View style={s.fill} testID="home-list">
      <HomeImpressionsContext.Provider value={impressions}>
        <HomeRowContext.Provider value={rowState}>
          <HomeMotionProvider value={motion}>
            <CardMotionListProvider value={cardMotion}>
              <AnimatedFlashList
                ref={listRef}
                data={rows}
                renderItem={renderHomeRow}
                keyExtractor={getHomeRowKey}
                getItemType={getHomeRowType}
                ListHeaderComponent={listHeader}
                ListFooterComponent={<Animated.View style={footerStyle} testID="home-list-footer">{feedState()}</Animated.View>}
                onScroll={scroll.onScroll}
                scrollEventThrottle={16}
                onCommitLayoutEffect={scroll.measureRows}
                contentContainerStyle={{ paddingBottom: bottomSpace }}
                onEndReached={feed.loadMore}
                onEndReachedThreshold={HOME.loadMoreAt / windowHeight}
                refreshControl={<RefreshControl refreshing={feed.isRefreshing} onRefresh={refresh} tintColor={Colors.primaryStrong} />}
              />
            </CardMotionListProvider>
          </HomeMotionProvider>
        </HomeRowContext.Provider>
      </HomeImpressionsContext.Provider>
      <NewAdsPill count={newAds.count} capped={newAds.capped} onPress={showNewAds} />
      <StickyCategoryBar isShown={scroll.categoriesShown} onOpen={onOpenCategory} />
      <StickyFiltersBar isShown={scroll.filtersShown} selected={section} onSelect={selectInBar} />
    </View>
  )
}

const s = StyleSheet.create({
  // The bars wait above the page's top edge, out of sight.
  fill: { flex: 1, overflow: 'hidden', backgroundColor: Colors.surface },
})
