import React, { useCallback } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { FlashList } from '@shopify/flash-list'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CardSkeletonList } from '../../../components/cards/CardSkeletonList'
import { LARGE_CARD_GAP } from '../../../components/cards/largeCardLayout'
import { PageTitle, PageTitleButton } from '../../../components/navigation/PageTitle'
import { DeletionScheduledBanner } from '../../../components/profile/DeletionScheduledBanner'
import { LoadFailure } from '../../../components/states/LoadFailure'
import { MoreAdsError, MoreAdsLoading } from '../../../components/states/MoreAds'
import { StateBlock } from '../../../components/states/StateBlock'
import { StateButton } from '../../../components/states/StateButton'
import { StaleDataBanner } from '../../../components/ui/StaleDataBanner'
import { STAYS_PUT } from '../../../constants/listPosition'
import { Colors } from '../../../constants/colors'
import { MY_LISTINGS_FAB_BOTTOM_OFFSET, MY_LISTINGS_FAB_SIZE, getMyListingsBottomPadding } from '../../../constants/myListingsLayout'
import { createShadow } from '../../../constants/shadows'
import { Spacing } from '../../../constants/spacing'
import { useUnreadNotificationsCount } from '../../../hooks/useProfile'
import { postEntryRoute } from '../../../navigation/listingRoutes'
import type { MyListingItem } from '../../../types/my-listings.types'
import { myListingKey } from '../../../utils/myListingKey'
import { MyListingOwnerCard } from '../components/MyListingOwnerCard'
import { MyListingsFilters } from '../components/MyListingsFilters'
import { MyListingsRowsSkeleton } from '../components/MyListingsRowsSkeleton'
import { SectionRow } from '../components/SectionRow'
import { useMyListingsPage, type SectionGroup } from '../hooks/useMyListingsPage'

/** "الكل" lists sections, and a section lists ads. */
type Row = SectionGroup | MyListingItem

const isGroup = (row: Row): row is SectionGroup => 'section' in row
const keyOf = (row: Row) => (isGroup(row) ? row.section : myListingKey(row))
const typeOf = (row: Row) => (isGroup(row) ? 'section' : 'ad')

function AdGap() {
  return <View style={s.adGap} />
}

function SectionGap() {
  return <View style={s.sectionGap} />
}

export function MyListingsPage() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const unread = useUnreadNotificationsCount()
  const page = useMyListingsPage()
  const { cards, selectCategory } = page
  const isAll = page.category === 'all'
  const rows: Row[] = page.isLoading ? [] : isAll ? page.groups : page.items
  const add = () => router.push(postEntryRoute())

  const renderRow = useCallback(
    ({ item }: { item: Row }) =>
      isGroup(item) ? (
        <SectionRow section={item.section} count={item.count} items={item.items} onShowAll={selectCategory} cards={cards} />
      ) : (
        <View style={s.ad}>
          <MyListingOwnerCard
            item={item}
            size="large"
            isBusy={cards.isBusy(item)}
            onOpen={cards.onOpen}
            onEdit={cards.onEdit}
            onMenu={cards.onMenu}
          />
        </View>
      ),
    [cards, selectCategory],
  )

  const loadMore = () => {
    if (page.hasNextPage && !page.isLoadingMore && !page.isMoreFailed) page.loadMore?.()
  }

  const empty = page.isLoading ? (
    <View style={isAll ? undefined : s.ad} testID="my-listings-loading">
      {isAll ? <MyListingsRowsSkeleton /> : <CardSkeletonList />}
    </View>
  ) : page.isError ? (
    <LoadFailure testID="my-listings-error" error={page.error} title="تعذر تحميل الإعلانات" onRetry={() => void page.refresh()} />
  ) : (
    <StateBlock
      testID="my-listings-empty"
      art="empty"
      title="لا توجد إعلانات"
      text="لم يتم العثور على أي إعلانات مطابقة للتصنيف أو الفلتر المختار."
    >
      <StateButton testID="my-listings-empty-add" label="أضف إعلانك الأول" icon="add" onPress={add} />
    </StateBlock>
  )

  const footer = page.isLoadingMore ? (
    <MoreAdsLoading testID="my-listings-more-loading" label="جارٍ تحميل الإعلانات" />
  ) : page.isMoreFailed ? (
    <MoreAdsError
      testID="my-listings-more-failed"
      notice={{ title: 'تعذر تحميل الإعلانات', text: 'حاول مرة أخرى.' }}
      retryLabel="إعادة المحاولة"
      onRetry={() => page.loadMore?.()}
    />
  ) : null

  return (
    <View style={s.root}>
      <View style={{ paddingTop: insets.top }}>
        <PageTitle
          title="إعلاناتي"
          onBack={() => router.back()}
          backTestID="my-listings-back"
          action={
            <PageTitleButton
              testID="my-listings-notifications"
              icon="notifications-outline"
              label="الإشعارات"
              count={unread}
              onPress={() => router.push('/profile/notifications')}
            />
          }
        />
      </View>
      {page.isError && rows.length > 0 ? <StaleDataBanner onRetry={page.refresh} isRefetching={page.refreshing} /> : null}
      <FlashList
        testID="my-listings-list"
        maintainVisibleContentPosition={STAYS_PUT}
        data={rows}
        keyExtractor={keyOf}
        getItemType={typeOf}
        renderItem={renderRow}
        ItemSeparatorComponent={isAll ? SectionGap : AdGap}
        ListHeaderComponent={
          <View style={s.header}>
            <DeletionScheduledBanner style={s.banner} />
            <MyListingsFilters
              category={page.category}
              status={page.status}
              deal={page.deal}
              counts={page.counts}
              onCategory={selectCategory}
              onStatus={page.selectStatus}
              onDeal={page.selectDeal}
            />
          </View>
        }
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshing={page.refreshing}
        onRefresh={page.onRefresh}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: getMyListingsBottomPadding(insets.bottom) }}
      />
      <TouchableOpacity
        testID="my-listings-fab"
        style={[s.fab, { bottom: insets.bottom + MY_LISTINGS_FAB_BOTTOM_OFFSET }]}
        activeOpacity={0.8}
        onPress={add}
        accessibilityRole="button"
        accessibilityLabel="أضف إعلان"
      >
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.page },
  header: { gap: Spacing.space3, paddingTop: Spacing.space1, paddingBottom: Spacing.space3 },
  banner: { marginTop: 0, marginBottom: 0, marginHorizontal: Spacing.space4 },
  ad: { paddingHorizontal: Spacing.space4 },
  adGap: { height: LARGE_CARD_GAP },
  sectionGap: { height: Spacing.space4 },
  fab: {
    position: 'absolute',
    left: Spacing.space4, // Bottom-left in RTL
    width: MY_LISTINGS_FAB_SIZE,
    height: MY_LISTINGS_FAB_SIZE,
    borderRadius: MY_LISTINGS_FAB_SIZE / 2,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
    ...createShadow({ color: Colors.primaryStrong, offsetY: 6, opacity: 0.28, radius: 14, elevation: 6, tintAndroid: true }),
  },
})
