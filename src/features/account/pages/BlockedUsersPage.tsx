import React, { useCallback, useMemo } from 'react'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PageTitle } from '../../../components/navigation/PageTitle'
import { LoadFailure } from '../../../components/states/LoadFailure'
import { MoreAdsError, MoreAdsLoading } from '../../../components/states/MoreAds'
import { StateBlock } from '../../../components/states/StateBlock'
import { StaleDataBanner } from '../../../components/ui/StaleDataBanner'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { useBlockedUsersInfinite } from '../../../hooks/useModeration'
import { usePullToRefresh } from '../../../hooks/usePullToRefresh'
import type { BlockedUserItem } from '../../../types/moderation.types'
import { itemsOfPages } from '../../../utils/pagedItems'
import { BlockedUserRow } from '../components/BlockedUserRow'
import { BlockedUsersSkeleton } from '../components/BlockedUsersSkeleton'
import { useUnblockWithConfirm } from '../hooks/useUnblockWithConfirm'

export function BlockedUsersPage() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const list = useBlockedUsersInfinite(true)
  const { refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = list
  const users = useMemo(() => itemsOfPages(list.data?.pages, (page) => page.items), [list.data])
  const { unblockingId, askToUnblock } = useUnblockWithConfirm()
  const { refreshing, onRefresh } = usePullToRefresh(refetch)

  const renderItem = useCallback(
    ({ item, index }: { item: BlockedUserItem; index: number }) => (
      <BlockedUserRow
        user={item}
        isBusy={unblockingId === item.id}
        isFirst={index === 0}
        isLast={index === users.length - 1}
        onUnblock={askToUnblock}
      />
    ),
    [askToUnblock, unblockingId, users.length],
  )

  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) void fetchNextPage()
  }

  const isStale = list.isError && !isFetchNextPageError && users.length > 0

  const empty = list.isPending ? (
    <BlockedUsersSkeleton />
  ) : list.isError ? (
    <LoadFailure testID="blocked-users-error" error={list.error} title="تعذّر تحميل قائمة المستخدمين المحظورين" onRetry={() => void refetch()} />
  ) : (
    <StateBlock
      testID="blocked-users-empty"
      art="none"
      title="لا يوجد مستخدمون محظورون"
      text="عند حظر أي مستخدم سيظهر هنا ويمكنك إلغاء الحظر في أي وقت."
    />
  )

  const footer = isFetchingNextPage ? (
    <MoreAdsLoading testID="blocked-users-footer-loader" label="جارٍ تحميل المزيد" />
  ) : isFetchNextPageError ? (
    <MoreAdsError
      testID="blocked-users-more-failed"
      notice={{ title: 'تعذّر تحميل المزيد', text: 'حاول مرة أخرى.' }}
      retryLabel="إعادة المحاولة"
      onRetry={() => void fetchNextPage()}
    />
  ) : undefined

  return (
    <View style={s.root} testID="blocked-users-screen">
      <View style={{ paddingTop: insets.top }}>
        <PageTitle title="المستخدمون المحظورون" onBack={() => router.back()} backTestID="blocked-users-back" />
      </View>
      {isStale ? <StaleDataBanner onRetry={() => refetch()} isRefetching={list.isRefetching} /> : null}
      <FlatList
        testID="blocked-users-list"
        data={users}
        keyExtractor={(user) => user.id}
        renderItem={renderItem}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} colors={[Colors.primary]} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, Spacing.space4) }]}
      />
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.page },
  content: { paddingHorizontal: Spacing.space4, paddingTop: Spacing.space2 },
})
