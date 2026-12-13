import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react'
import { RefreshControl, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { FlashList, type FlashListRef } from '@shopify/flash-list'
import { Colors } from '../../../constants/colors'
import { useAuthStore } from '../../../store/authStore'
import type { HomeFeedLocationParams, HomeFeedSection } from '../api/homeFeedTypes'
import { useHomeFeed } from '../hooks/useHomeFeed'
import { useIsOnline } from '../hooks/useIsOnline'
import { useNewAdsCount } from '../hooks/useNewAdsCount'
import { useSlowLoad } from '../hooks/useSlowLoad'
import { useHomeRemovedStore } from '../store/homeRemovedStore'
import { getHomeRowKey, getHomeRowType, type HomeRow } from '../utils/buildHomeRows'
import { HomeFeedFooter } from './HomeFeedFooter'
import { HomeFeedSkeleton } from './HomeFeedSkeleton'
import { HomeFeedEmptyState, HomeFeedErrorState, HomeNewAdsPill, HomeOfflineBar } from './HomeFeedStates'
import { HomeLargeRow, HomePairRow, HomeStripRow } from './rows/HomeFeedRows'
import { HomeSectionTabs } from './HomeSectionTabs'

/** Plan 6.2: ask for more once 60% of what is loaded has been scrolled. */
export const LOAD_MORE_AT = 0.6

export interface HomeFeedListHandle {
  /** Home tab tapped while on home (plan 6.3): back to the top and a fresh session. */
  scrollToTopAndRefresh: () => void
}

export interface HomeFeedListProps {
  section: HomeFeedSection
  onSectionChange: (section: HomeFeedSection) => void
  /** The server flag. Every call below waits for it (privacy: nothing goes out from the old home). */
  flagOn: boolean
  /** The home is the screen in front (new-listings checks run only then). */
  focused: boolean
  location?: HomeFeedLocationParams
  onAddListing: () => void
  onSignIn: () => void
  /** Content above the tabs (banners, categories), kept inside the one list. */
  ListTopComponent?: React.ReactElement | null
}

function renderRow({ item }: { item: HomeRow }) {
  switch (item.type) {
    case 'large':
      return <HomeLargeRow row={item} />
    case 'pair':
      return <HomePairRow row={item} />
    case 'strip':
      return <HomeStripRow row={item} />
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
  { section, onSectionChange, flagOn, focused, location, onAddListing, onSignIn, ListTopComponent },
  ref,
) {
  const listRef = useRef<FlashListRef<HomeRow>>(null)
  const isLoggedIn = useAuthStore((s) => Boolean(s.isLoggedIn))
  const removedKeys = useHomeRemovedStore((s) => s.keys)
  const isOnline = useIsOnline()

  const feed = useHomeFeed({ section, location, enabled: flagOn, removedKeys })
  const newAds = useNewAdsCount({ section, since: feed.since, enabled: flagOn && focused && isOnline })
  const slow = useSlowLoad(feed.isInitialLoading)

  const scrollToTop = useCallback((animated = true) => {
    listRef.current?.scrollToOffset({ offset: 0, animated })
  }, [])

  const scrollToTopAndRefresh = useCallback(() => {
    scrollToTop()
    void feed.refresh()
  }, [scrollToTop, feed])

  useImperativeHandle(ref, () => ({ scrollToTopAndRefresh }), [scrollToTopAndRefresh])

  // 13: each tab keeps its own scroll.
  const offsets = useRef<Partial<Record<HomeFeedSection, number>>>({})
  const changeSection = useCallback(
    (next: HomeFeedSection) => {
      if (next === section) {
        scrollToTop()
        return
      }
      onSectionChange(next)
    },
    [section, onSectionChange, scrollToTop],
  )
  const hasRows = feed.rows.length > 0
  useEffect(() => {
    if (!hasRows) return
    const offset = offsets.current[section] ?? 0
    const id = requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset, animated: false }))
    return () => cancelAnimationFrame(id)
    // Only when the tab changes or its first rows arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, hasRows])

  // 3: load more at 60%, never twice at once (the hook guards it).
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent
      offsets.current[section] = contentOffset.y
      if (contentSize.height > 0 && contentOffset.y + layoutMeasurement.height >= contentSize.height * LOAD_MORE_AT) {
        feed.loadMore()
      }
    },
    [section, feed],
  )

  // 6: when the connection comes back, retry what failed.
  const wasOnline = useRef(isOnline)
  useEffect(() => {
    if (isOnline && !wasOnline.current) {
      if (feed.isInitialError) feed.retry()
      else if (feed.isMoreError) feed.retryMore()
    }
    wasOnline.current = isOnline
  }, [isOnline, feed])

  const guestLimited = !isLoggedIn && feed.errorKind === 'rate_limited'

  let emptyComponent: React.ReactElement | null = null
  if (feed.isInitialLoading) emptyComponent = <HomeFeedSkeleton slow={slow} />
  else if (feed.isInitialError) emptyComponent = <HomeFeedErrorState kind={feed.errorKind ?? 'server'} onRetry={feed.retry} />
  else if (feed.isEmpty) emptyComponent = <HomeFeedEmptyState section={section} onAddListing={onAddListing} />

  const header = (
    <View>
      {ListTopComponent ?? null}
      <HomeSectionTabs value={section} onChange={changeSection} />
      {!isOnline && hasRows ? <HomeOfflineBar /> : null}
    </View>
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

  // The end row is drawn by the footer, so the list shows card rows only.
  const data = feed.rows[feed.rows.length - 1]?.type === 'end' ? feed.rows.slice(0, -1) : feed.rows

  return (
    <View style={s.fill} testID="home-feed-list">
      <FlashList
        ref={listRef}
        data={data}
        renderItem={renderRow}
        keyExtractor={getHomeRowKey}
        getItemType={getHomeRowType}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyComponent}
        ListFooterComponent={footer}
        onScroll={onScroll}
        scrollEventThrottle={64}
        onEndReached={feed.loadMore}
        onEndReachedThreshold={1}
        refreshControl={
          <RefreshControl refreshing={feed.isRefreshing} onRefresh={() => void feed.refresh()} tintColor={Colors.primary} />
        }
      />
      <HomeNewAdsPill count={newAds.count} capped={newAds.capped} onPress={scrollToTopAndRefresh} />
    </View>
  )
})

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: Colors.surface },
})
