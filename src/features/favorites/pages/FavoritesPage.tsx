import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CardLink } from '../../../components/cards/CardLink'
import { CardSkeletonList } from '../../../components/cards/CardSkeletonList'
import { LARGE_CARD_GAP } from '../../../components/cards/largeCardLayout'
import { PageTitle } from '../../../components/navigation/PageTitle'
import { LoadFailure } from '../../../components/states/LoadFailure'
import { MoreAdsError, MoreAdsLoading } from '../../../components/states/MoreAds'
import { StateBlock } from '../../../components/states/StateBlock'
import { StateButton } from '../../../components/states/StateButton'
import { PillRow } from '../../../components/ui/PillRow'
import { StaleDataBanner } from '../../../components/ui/StaleDataBanner'
import { STAYS_PUT } from '../../../constants/listPosition'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { useFavorites } from '../../../hooks/useListings'
import { usePullToRefresh } from '../../../hooks/usePullToRefresh'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { cardKey } from '../../../utils/cardItemHelpers'
import {
  FAVORITES_CATEGORY_FILTERS,
  normalizeFavoritesTabParam,
  type FavoritesTabId,
} from '../../../utils/favoritesCategoryTabs'

const PILLS = FAVORITES_CATEGORY_FILTERS.map(({ id, label }) => ({ key: id, label }))

function renderCard({ item }: { item: UnifiedCardItem }) {
  return <CardLink item={item} />
}

function Gap() {
  return <View style={s.gap} />
}

export function FavoritesPage() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ tab?: string | string[] }>()
  const askedTab = useMemo(() => normalizeFavoritesTabParam(params.tab), [params.tab])
  const [tab, setTab] = useState<FavoritesTabId>(askedTab)
  useEffect(() => {
    setTab(askedTab)
  }, [askedTab])

  const list = useFavorites(tab)
  const { refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = list
  const { refreshing, onRefresh } = usePullToRefresh(refetch)
  const items = list.data ?? []
  const isFailed = list.isError && items.length === 0
  const isStale = list.isError && !isFetchNextPageError && items.length > 0

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) void fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

  const empty = list.isPending ? (
    <View testID="favorites-skeleton">
      <CardSkeletonList />
    </View>
  ) : isFailed ? (
    <LoadFailure testID="favorites-error" error={list.error} title="تعذر تحميل المفضلة" onRetry={() => void refetch()} />
  ) : (
    <StateBlock
      testID="favorites-empty"
      art="empty"
      title="لا توجد مفضلة"
      text="لم تقم بإضافة أي إعلانات إلى قائمتك المفضلة حتى الآن."
    >
      <StateButton
        testID="favorites-empty-browse"
        label="تصفح الإعلانات"
        icon="search"
        onPress={() => router.push('/(tabs)/search')}
      />
    </StateBlock>
  )

  const footer = isFetchingNextPage ? (
    <MoreAdsLoading testID="favorites-more-loading" label="جارٍ تحميل الإعلانات" />
  ) : isFetchNextPageError ? (
    <MoreAdsError
      testID="favorites-more-failed"
      notice={{ title: 'تعذر تحميل الإعلانات', text: 'حاول مرة أخرى.' }}
      retryLabel="إعادة المحاولة"
      onRetry={() => void fetchNextPage()}
    />
  ) : null

  return (
    <View style={s.root}>
      <View style={{ paddingTop: insets.top }}>
        <PageTitle title="المفضلة" onBack={() => router.back()} backTestID="favorites-back" />
      </View>
      {isStale ? <StaleDataBanner onRetry={() => refetch()} isRefetching={list.isRefetching} /> : null}
      <FlashList
        testID="favorites-list"
        maintainVisibleContentPosition={STAYS_PUT}
        data={items}
        keyExtractor={cardKey}
        renderItem={renderCard}
        ItemSeparatorComponent={Gap}
        // A page that never loaded has nothing to choose between.
        ListHeaderComponent={
          isFailed && tab === 'all' ? null : (
            <View style={s.pills}>
              <PillRow testID="favorites-tab" pills={PILLS} selected={tab} onSelect={setTab} />
            </View>
          )
        }
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshing={refreshing}
        onRefresh={onRefresh}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: Spacing.space4,
          paddingTop: Spacing.space1,
          paddingBottom: Math.max(insets.bottom, Spacing.space4),
        }}
      />
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.page },
  pills: { paddingBottom: Spacing.space3 },
  gap: { height: LARGE_CARD_GAP },
})
