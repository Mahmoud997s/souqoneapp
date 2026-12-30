import React, { useCallback, useMemo, useState } from 'react'
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PageTitle, PageTitleButton } from '../../../components/navigation/PageTitle'
import { LoadFailure } from '../../../components/states/LoadFailure'
import { MoreAdsError, MoreAdsLoading } from '../../../components/states/MoreAds'
import { StateBlock } from '../../../components/states/StateBlock'
import { StateButton } from '../../../components/states/StateButton'
import { PillRow } from '../../../components/ui/PillRow'
import { StaleDataBanner } from '../../../components/ui/StaleDataBanner'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import {
  useDeleteNotification,
  useMarkAllRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationsCount,
} from '../../../hooks/useProfile'
import { usePullToRefresh } from '../../../hooks/usePullToRefresh'
import type { NotificationItem } from '../../../types/api.types'
import { groupNotificationsByDate } from '../../../utils/notificationDates'
import { navigateFromNotification } from '../../../utils/notificationRouter'
import { itemsOfPages } from '../../../utils/pagedItems'
import { formatRelativeTimeAr } from '../../../utils/timeAgo'
import { NotificationCard } from '../components/NotificationCard'
import { NotificationsSkeleton } from '../components/NotificationsSkeleton'
import { NOTIFICATION_FILTERS, type NotificationFilterKey } from '../model/notificationFilters'

const PILLS = NOTIFICATION_FILTERS.map(({ key, label }) => ({ key, label }))

function Gap() {
  return <View style={s.gap} />
}

export function NotificationsPage() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [filter, setFilter] = useState<NotificationFilterKey>('all')
  const [now, setNow] = useState(() => new Date())
  useFocusEffect(useCallback(() => setNow(new Date()), []))

  const list = useNotifications(filter)
  const { refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = list
  const items = useMemo(() => itemsOfPages(list.data?.pages, (page) => page.items), [list.data])
  const sections = useMemo(() => groupNotificationsByDate(items, now), [items, now])
  const isFailed = list.isError && items.length === 0
  const isStale = list.isError && !isFetchNextPageError && items.length > 0

  // The server's count leaves chats out, so a chat notice on the screen also counts.
  const unreadOnServer = useUnreadNotificationsCount()
  const hasUnread = unreadOnServer > 0 || items.some((item) => !item.isRead)
  const { mutate: markAllRead, isPending: isMarking } = useMarkAllRead()
  const { mutate: markRead } = useMarkNotificationRead()
  const { mutate: remove } = useDeleteNotification()

  const { refreshing, onRefresh } = usePullToRefresh(
    useCallback(() => {
      setNow(new Date())
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      return refetch()
    }, [refetch]),
  )

  const open = useCallback(
    (item: NotificationItem) => {
      void Haptics.selectionAsync()
      if (!item.isRead) markRead(item.id)
      navigateFromNotification(item.data, { fallbackToList: false })
    },
    [markRead],
  )

  const renderItem = useCallback(
    ({ item }: { item: NotificationItem }) => (
      <NotificationCard item={item} time={formatRelativeTimeAr(item.createdAt, now)} onPress={open} onDelete={remove} />
    ),
    [now, open, remove],
  )

  const choose = (next: NotificationFilterKey) => {
    void Haptics.selectionAsync()
    setFilter(next)
  }

  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) void fetchNextPage()
  }

  const empty = list.isPending ? (
    <NotificationsSkeleton />
  ) : isFailed ? (
    <LoadFailure testID="notifications-error" error={list.error} title="تعذر تحميل الإشعارات" onRetry={() => void refetch()} />
  ) : (
    <StateBlock
      testID="notifications-empty"
      art="empty"
      title="لا توجد إشعارات حالياً"
      text="عِندما تتلقى تحديثات أو رسائل جديدة، ستظهر هنا مباشرة."
    >
      <StateButton
        testID="notifications-empty-browse"
        label="تصفح الإعلانات المتاحة"
        icon="search"
        onPress={() => router.push('/(tabs)/search')}
      />
    </StateBlock>
  )

  const footer = isFetchingNextPage ? (
    <MoreAdsLoading testID="notifications-more-loading" label="جارٍ تحميل الإشعارات" />
  ) : isFetchNextPageError ? (
    <MoreAdsError
      testID="notifications-more-failed"
      notice={{ title: 'تعذر تحميل الإشعارات', text: 'حاول مرة أخرى.' }}
      retryLabel="إعادة المحاولة"
      onRetry={() => void fetchNextPage()}
    />
  ) : null

  return (
    <View style={s.root}>
      <View style={{ paddingTop: insets.top }}>
        <PageTitle
          title="الإشعارات"
          onBack={() => router.back()}
          backTestID="notifications-back"
          action={
            hasUnread ? (
              <PageTitleButton
                testID="notifications-mark-all-read"
                icon="checkmark-done"
                label="تحديد الكل كمقروء"
                onPress={() => {
                  if (isMarking) return
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
                  markAllRead()
                }}
              />
            ) : null
          }
        />
      </View>
      {isStale ? <StaleDataBanner onRetry={() => refetch()} isRefetching={list.isRefetching} /> : null}
      <SectionList
        testID="notifications-list"
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <Text style={s.day} maxFontSizeMultiplier={CardSystem.maxFontScale} accessibilityRole="header">
            {section.title}
          </Text>
        )}
        stickySectionHeadersEnabled={false}
        ItemSeparatorComponent={Gap}
        // A list that never loaded has nothing to choose between.
        ListHeaderComponent={
          isFailed && filter === 'all' ? null : (
            <View style={s.pills}>
              <PillRow testID="notifications-filter" pills={PILLS} selected={filter} onSelect={choose} />
            </View>
          )
        }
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
  content: { paddingHorizontal: Spacing.space4, paddingTop: Spacing.space1 },
  pills: { paddingBottom: Spacing.space1 },
  day: {
    ...Typography.small.bold,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
    paddingHorizontal: Spacing.space1,
    paddingTop: Spacing.space2,
    paddingBottom: Spacing.space2,
  },
  gap: { height: Spacing.space3 },
})
