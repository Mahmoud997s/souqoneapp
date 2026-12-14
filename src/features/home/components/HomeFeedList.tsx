import React, { createContext, forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { FlashList, type FlashListRef } from '@shopify/flash-list'
import Animated, { FadeIn, runOnJS, useAnimatedScrollHandler, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { useOptionalNavVisibility } from '../../../context/NavVisibilityContext'
import { restoreNavAtTop, stepNavVisibility } from '../../../hooks/useScrollAwareNav'
import { Colors } from '../../../constants/colors'
import { CardMotionListProvider } from '../../../components/ui/motion/CardMotionList'
import { useAuthStore } from '../../../store/authStore'
import type { HomeFeedLocation, HomeFeedLocationParams, HomeFeedSection } from '../api/homeFeedTypes'
import { useHomeFeed } from '../hooks/useHomeFeed'
import { useIsOnline } from '../hooks/useIsOnline'
import { useNewAdsCount } from '../hooks/useNewAdsCount'
import { useSlowLoad } from '../hooks/useSlowLoad'
import { useHomeRemovedStore } from '../store/homeRemovedStore'
import { getHomeRowKey, getHomeRowType, type HomeRow } from '../utils/buildHomeRows'
import { HomeFeedFooter, HomeFeedLoadingBox, HomeFeedRetryBox } from './HomeFeedFooter'
import { HomeFeedSkeleton } from './HomeFeedSkeleton'
import { HomeFeedEmptyState, HomeFeedErrorState, HomeNewAdsPill, HomeOfflineBar } from './HomeFeedStates'
import { HomeLargeRow, HomeOwnRow, HomeOperatorRow, HomeOperatorsRow, HomePairRow, HomeStripRow } from './rows/HomeFeedRows'
import { settleTarget } from '../utils/homeHeaderMotion'
import { HomeMotionProvider, type HomeMotionValue } from '../motion/HomeCardMotion'
import { createEnterTracker } from '../motion/homeEnterTracker'
import { useAppReducedMotion } from '../../../utils/listing-detail/useAppReducedMotion'
import { trackFeedEvent } from '../events/feedEventsQueue'
import { createHomeImpressionTracker, feedPositions } from '../events/homeImpressions'
import { HomeImpressionsContext, type HomeImpressionsValue } from '../events/useSliderImpressions'
import { useSettledFeedImpressions } from '../events/settledFeedImpressions'
import { prefetchRowPhotos } from '../utils/prefetchRowPhotos'

const AnimatedFlashList = Animated.createAnimatedComponent(FlashList) as unknown as typeof FlashList

/** Prototype: the header rests open or closed, 160ms after the page stops with the finger up. */
const SETTLE_DELAY_MS = 160

/** Plan 6.6: the loading shape fades in. */
const SKELETON_FADE_MS = 250

/** Plan 6.2: ask for more once 60% of what is loaded has been scrolled. */
export const LOAD_MORE_AT = 0.6

/** P9: pages let go at the top come back once the reader is this many screens from their gap. */
export const LOAD_PREVIOUS_SCREENS = 2

interface HomeGapValue {
  isFetching: boolean
  isError: boolean
  retry: () => void
}
const HomeGapContext = createContext<HomeGapValue>({ isFetching: false, isError: false, retry: () => {} })

/** P9: where the pages let go at the top stood, while they load back. */
function HomeGapRow() {
  const gap = useContext(HomeGapContext)
  if (gap.isError) return <HomeFeedRetryBox testID="home-feed-gap-error" onRetry={gap.retry} />
  return <HomeFeedLoadingBox testID="home-feed-gap" />
}

/**
 * True when the reader is near the gap row (P9). The worklet asks only once per
 * gap place, so a page is not asked again on every frame.
 */
export function nearGap(y: number, viewport: number, gapBottom: number): boolean {
  'worklet'
  return gapBottom >= 0 && y <= gapBottom + viewport * LOAD_PREVIOUS_SCREENS
}

export interface HomeFeedListHandle {
  /** Home tab tapped while on home (plan 6.3): back to the top and a fresh session. */
  scrollToTopAndRefresh: () => void
}

export interface HomeFeedListProps {
  section: HomeFeedSection
  /** The server flag. Every call below waits for it (privacy: nothing goes out from the old home). */
  flagOn: boolean
  /** The server has not answered yet: show the first-open loading shape meanwhile. */
  waitingForFlag?: boolean
  /** The home is the screen in front (new-listings checks run only then). */
  focused: boolean
  location?: HomeFeedLocationParams
  onAddListing: () => void
  onSignIn: () => void
  /** Content at the top of the list (the category grid), kept inside the one list. */
  ListTopComponent?: React.ReactElement | null
  /** List scroll, written on the UI thread; the header and grid read it. */
  scrollY?: SharedValue<number>
  /** Space under the floating header. */
  topInset?: number
  /** Bottom edge of the screen's header as it moves; the new-ads pill sits under it. */
  headerBottom?: SharedValue<number>
  /** Rest the header open or closed when the page stops half way (off with reduced motion). */
  settleHeader?: boolean
  /**
   * Where a section opened for the first time starts, given the scroll of the
   * one being left (the smart home keeps its header closed when it was closed).
   */
  firstOffsetFor?: (leavingY: number) => number
  /**
   * The server's answer to "where is this home for" (page one's location), told
   * only when the place itself changes, so the header pill can name it.
   */
  onServerLocation?: (location: HomeFeedLocation | null) => void
}

/** The same place: the pill would read the same. */
export function samePlace(a: HomeFeedLocation | null, b: HomeFeedLocation | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return (
    a.source === b.source &&
    a.wilayaId === b.wilayaId &&
    a.governorateId === b.governorateId &&
    a.wilayaName === b.wilayaName &&
    a.governorateName === b.governorateName
  )
}

function renderRow({ item }: { item: HomeRow }) {
  switch (item.type) {
    case 'own':
      return <HomeOwnRow row={item} />
    case 'large':
      return <HomeLargeRow row={item} />
    case 'operator':
      return <HomeOperatorRow row={item} />
    case 'operators':
      return <HomeOperatorsRow row={item} />
    case 'pair':
      return <HomePairRow row={item} />
    case 'strip':
      return <HomeStripRow row={item} />
    case 'gap':
      return <HomeGapRow />
    default:
      return null
  }
}

/**
 * The smart home list (plan 6.1, 6.3): one FlashList, one row type each, and
 * every state of the home in one place.
 *
 * 1 first open: skeleton · 2 pull to refresh · 3 load more · 4 first-open
 * error · 5 inline load-more error · 6 offline bar over the loaded cards and
 * a retry when the net returns · 7 slow net text · 8 empty tab with "add
 * listing" · 9 end with support and back to top · 10 new listings pill ·
 * 11 removed listing drops out · 12 guest limit asks to sign in · 13 each tab
 * keeps its scroll · 14 home tab tap: top and refresh.
 */
export const HomeFeedList = forwardRef<HomeFeedListHandle, HomeFeedListProps>(function HomeFeedList(
  { section, flagOn, waitingForFlag = false, focused, location, onAddListing, onSignIn, ListTopComponent, scrollY: scrollYProp, topInset = 0, headerBottom, settleHeader = false, firstOffsetFor, onServerLocation },
  ref,
) {
  const ownScrollY = useSharedValue(0)
  const scrollY = scrollYProp ?? ownScrollY
  const nav = useOptionalNavVisibility()
  const listRef = useRef<FlashListRef<HomeRow>>(null)
  const isLoggedIn = useAuthStore((s) => Boolean(s.isLoggedIn))
  const removedKeys = useHomeRemovedStore((s) => s.keys)
  const isOnline = useIsOnline()

  const feed = useHomeFeed({ section, location, enabled: flagOn, removedKeys })
  const newAds = useNewAdsCount({ section, since: feed.since, enabled: flagOn && focused && isOnline })
  const slow = useSlowLoad(feed.isInitialLoading)

  // D15: the header names the place the server ranked by; told only when it changes.
  const toldPlace = useRef<HomeFeedLocation | null>(null)
  useEffect(() => {
    if (!onServerLocation || !feed.location || samePlace(toldPlace.current, feed.location)) return
    toldPlace.current = feed.location
    onServerLocation(feed.location)
  }, [feed.location, onServerLocation])

  const scrollToTop = useCallback((animated = true) => {
    listRef.current?.scrollToOffset({ offset: 0, animated })
  }, [])

  const scrollToTopAndRefresh = useCallback(() => {
    scrollToTop()
    void feed.refresh()
  }, [scrollToTop, feed])

  useImperativeHandle(ref, () => ({ scrollToTopAndRefresh }), [scrollToTopAndRefresh])

  // 13: each tab keeps its own scroll. The scroll of the tab being left is
  // read when the section changes, then the new tab's scroll comes back.
  const offsets = useRef<Partial<Record<HomeFeedSection, number>>>({})
  const shownSection = useRef(section)
  const hasRows = feed.rows.length > 0
  useEffect(() => {
    if (shownSection.current !== section) {
      const leavingY = scrollY.value
      offsets.current[shownSection.current] = leavingY
      shownSection.current = section
      if (offsets.current[section] === undefined && firstOffsetFor) offsets.current[section] = firstOffsetFor(leavingY)
    }
    if (!hasRows) return
    const offset = offsets.current[section] ?? 0
    const id = requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset, animated: false }))
    return () => cancelAnimationFrame(id)
    // Only when the tab changes or its first rows arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, hasRows])

  // 3: load more at 60%, asked once per content height (the hook also guards it).
  const loadMoreRef = useRef(feed.loadMore)
  loadMoreRef.current = feed.loadMore
  const requestMore = useCallback(() => loadMoreRef.current(), [])
  const askedAtHeight = useSharedValue(-1)

  // P9: the gap row's bottom in the list, read from FlashList's own layout (no measuring per frame).
  const loadPreviousRef = useRef(feed.loadPrevious)
  loadPreviousRef.current = feed.loadPrevious
  const requestPrevious = useCallback(() => loadPreviousRef.current(), [])
  const gapBottom = useSharedValue(-1)
  const askedAtGap = useSharedValue(-1)

  // The end row is drawn by the footer, so the list shows card rows only.
  const data = useMemo(
    () => (feed.rows[feed.rows.length - 1]?.type === 'end' ? feed.rows.slice(0, -1) : feed.rows),
    [feed.rows],
  )
  // Photos of each new page start loading as soon as the page arrives (see prefetchRowPhotos).
  useEffect(() => prefetchRowPhotos(data), [data])

  // Plan 6.4: impressions, once per card per feed session. Events only leave the
  // device while the flag is on (the queue is off otherwise).
  const [impressions] = useState(() => createHomeImpressionTracker(trackFeedEvent))
  useEffect(() => impressions.setSession(feed.sessionId), [impressions, feed.sessionId])
  const positions = useMemo(() => feedPositions(data, feed.droppedItems), [data, feed.droppedItems])

  const gapIndex = useMemo(() => data.findIndex((r) => r.type === 'gap'), [data])
  const measureGap = useCallback(() => {
    if (gapIndex < 0) {
      gapBottom.value = -1
      return
    }
    const layout = listRef.current?.getLayout(gapIndex)
    gapBottom.value = layout ? layout.y + layout.height + topInset : -1
  }, [gapIndex, gapBottom, topInset])
  useEffect(() => {
    const id = requestAnimationFrame(measureGap)
    return () => cancelAnimationFrame(id)
  }, [measureGap, data])
  const impressionsValue = useMemo<HomeImpressionsValue>(() => ({ tracker: impressions, positions }), [impressions, positions])
  const positionsRef = useRef(positions)
  positionsRef.current = positions
  const reportVisibleRows = useCallback(
    (rows: HomeRow[]) => impressions.setVisibleRows(rows, positionsRef.current),
    [impressions],
  )
  const getList = useCallback(() => listRef.current, [])

  const { onMoveStart: impressionsMoveStart, onRest: impressionsRest } = useSettledFeedImpressions(getList, data, reportVisibleRows)

  // Header rest point (plan 6.6), only when the finger is up and the page stopped.
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelSettle = useCallback(() => {
    if (settleTimer.current) clearTimeout(settleTimer.current)
    settleTimer.current = null
  }, [])
  const settleSoon = useCallback(() => {
    cancelSettle()
    settleTimer.current = setTimeout(() => {
      settleTimer.current = null
      const target = settleTarget(scrollY.value)
      if (target !== null) listRef.current?.scrollToOffset({ offset: target, animated: true })
    }, SETTLE_DELAY_MS)
  }, [cancelSettle, scrollY])
  useEffect(() => cancelSettle, [cancelSettle])

  const navHidden = nav?.navHidden
  const lastY = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler(
    {
      onScroll: (e) => {
        const y = e.contentOffset.y
        scrollY.value = y
        if (navHidden) stepNavVisibility(navHidden, y, lastY)
        const h = e.contentSize.height
        if (h > 0 && h !== askedAtHeight.value && y + e.layoutMeasurement.height >= h * LOAD_MORE_AT) {
          askedAtHeight.value = h
          runOnJS(requestMore)()
        }
        const gap = gapBottom.value
        if (gap !== askedAtGap.value && nearGap(y, e.layoutMeasurement.height, gap)) {
          askedAtGap.value = gap
          runOnJS(requestPrevious)()
        }
      },
      onBeginDrag: () => {
        if (settleHeader) runOnJS(cancelSettle)()
        runOnJS(impressionsMoveStart)()
      },
      onEndDrag: () => {
        if (settleHeader) runOnJS(settleSoon)()
        runOnJS(impressionsRest)()
      },
      onMomentumBegin: () => {
        if (settleHeader) runOnJS(cancelSettle)()
        runOnJS(impressionsMoveStart)()
      },
      onMomentumEnd: (e) => {
        if (navHidden) restoreNavAtTop(navHidden, e.contentOffset.y)
        if (gapBottom.value >= 0) runOnJS(measureGap)()
        if (settleHeader) runOnJS(settleSoon)()
        runOnJS(impressionsRest)()
      },
    },
    [settleHeader, navHidden, requestMore, requestPrevious, measureGap, settleSoon, cancelSettle, impressionsMoveStart, impressionsRest],
  )

  // 6: when the connection comes back, retry what failed.
  const wasOnline = useRef(isOnline)
  useEffect(() => {
    if (isOnline && !wasOnline.current) {
      if (feed.isInitialError || feed.isSnapshot) feed.retry()
      else if (feed.isMoreError) feed.retryMore()
      else if (feed.isPreviousError) feed.loadPrevious()
    }
    wasOnline.current = isOnline
  }, [isOnline, feed])

  // Plan 6.6: cards enter once per round; a new section or a finished refresh starts a new round.
  const [tracker] = useState(createEnterTracker)
  const [round, setRound] = useState(0)
  const enteredSection = useRef(section)
  const wasRefreshing = useRef(feed.isRefreshing)
  useEffect(() => {
    const sectionChanged = enteredSection.current !== section
    const refreshDone = wasRefreshing.current && !feed.isRefreshing
    enteredSection.current = section
    wasRefreshing.current = feed.isRefreshing
    if (sectionChanged || refreshDone) {
      tracker.reset()
      setRound((r) => r + 1)
    }
  }, [section, feed.isRefreshing, tracker])
  const reduceMotion = useAppReducedMotion()
  const motion = useMemo<HomeMotionValue>(() => ({ tracker, round, reduceMotion }), [tracker, round, reduceMotion])
  const cardMotion = useMemo(() => ({ reduceMotion }), [reduceMotion])

  const gapValue = useMemo<HomeGapValue>(
    () => ({ isFetching: feed.isFetchingPrevious, isError: feed.isPreviousError, retry: feed.loadPrevious }),
    [feed.isFetchingPrevious, feed.isPreviousError, feed.loadPrevious],
  )

  const guestLimited = !isLoggedIn && feed.errorKind === 'rate_limited'

  let emptyComponent: React.ReactElement | null = null
  if (feed.isInitialLoading || (!flagOn && waitingForFlag)) {
    emptyComponent = (
      <Animated.View entering={FadeIn.duration(SKELETON_FADE_MS)}>
        <HomeFeedSkeleton slow={slow} />
      </Animated.View>
    )
  }
  else if (feed.isInitialError) emptyComponent = <HomeFeedErrorState kind={feed.errorKind ?? 'server'} onRetry={feed.retry} />
  else if (feed.isEmpty) emptyComponent = <HomeFeedEmptyState section={section} onAddListing={onAddListing} />

  const showOfflineBar = !isOnline && hasRows
  // Kept as the same element while nothing in it changed, so the list does not redraw its top.
  const header = useMemo(
    () => (
      <View>
        {ListTopComponent ?? null}
        {showOfflineBar ? <HomeOfflineBar /> : null}
      </View>
    ),
    [ListTopComponent, showOfflineBar],
  )

  const footer = hasRows ? (
    <HomeFeedFooter
      isFetchingMore={feed.isFetchingMore}
      isMoreError={feed.isMoreError}
      isEnd={!feed.hasMore && feed.rows[feed.rows.length - 1]?.type === 'end'}
      guestLimited={guestLimited}
      onRetryMore={feed.retryMore}
      onBackToTop={() => scrollToTop()}
      onSignIn={onSignIn}
    />
  ) : null

  return (
    <View style={s.fill} testID="home-feed-list">
      <HomeImpressionsContext.Provider value={impressionsValue}>
        <HomeGapContext.Provider value={gapValue}>
          <HomeMotionProvider value={motion}>
            <CardMotionListProvider value={cardMotion}>
              <AnimatedFlashList
                ref={listRef}
                data={data}
                renderItem={renderRow}
                keyExtractor={getHomeRowKey}
                getItemType={getHomeRowType}
                ListHeaderComponent={header}
                ListEmptyComponent={emptyComponent}
                ListFooterComponent={footer}
                onScroll={onScroll}
                scrollEventThrottle={16}
                contentContainerStyle={topInset > 0 ? { paddingTop: topInset } : undefined}
                onEndReached={feed.loadMore}
                onEndReachedThreshold={1}
                refreshControl={
                  <RefreshControl
                    refreshing={feed.isRefreshing}
                    onRefresh={() => void feed.refresh()}
                    tintColor={Colors.primary}
                    progressViewOffset={topInset}
                  />
                }
              />
            </CardMotionListProvider>
          </HomeMotionProvider>
        </HomeGapContext.Provider>
      </HomeImpressionsContext.Provider>
      <HomeNewAdsPill
        count={newAds.count}
        capped={newAds.capped}
        onPress={scrollToTopAndRefresh}
        headerBottom={headerBottom}
        reduceMotion={reduceMotion}
      />
    </View>
  )
})

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: Colors.surface },
})
