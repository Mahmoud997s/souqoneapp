import React, { useCallback } from 'react'
import {
  View,
  StyleSheet,
  ActivityIndicator,
  type ScrollViewProps,
} from 'react-native'
import Animated from 'react-native-reanimated'
import { router } from 'expo-router'
import { postEntryRoute } from '../../../navigation/listingRoutes'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { getMyListingsBottomPadding } from '../../../constants/myListingsLayout'
import { BROWSE_LIST_VIRTUALIZATION_PROPS } from '../../../constants/listVirtualization'
import { CardSkeletonList } from '../../cards/CardSkeletonList'
import { LARGE_CARD_GAP } from '../../cards/largeCardLayout'
import { EmptyState } from '../../ui/EmptyState'
import { getListErrorProps } from '../../../utils/getListErrorProps'
import type { MyListingCardHandlers, MyListingItem } from '../../../types/my-listings.types'
import { myListingKey } from '../../../utils/myListingKey'
import { MyListingOwnerCard } from './MyListingOwnerCard'
import { StaleDataBanner } from '../../listing-detail/StaleDataBanner'

interface MyListingsCategoryViewProps {
  data: MyListingItem[]
  isLoading: boolean
  isError?: boolean
  error?: unknown
  isRefreshing: boolean
  isFetchingNextPage: boolean
  hasNextPage: boolean
  fetchNextPage: () => void
  onRefresh: () => void
  cards: MyListingCardHandlers
  bottomInset: number
  topInset: number
  onScroll?: ScrollViewProps['onScroll']
  header?: React.ReactElement | null
}

export function MyListingsCategoryView({
  data,
  isLoading,
  isError,
  error,
  isRefreshing,
  isFetchingNextPage,
  hasNextPage,
  fetchNextPage,
  onRefresh,
  cards,
  bottomInset,
  topInset,
  onScroll,
  header,
}: MyListingsCategoryViewProps) {
  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])
  const { onOpen, onEdit, onMenu, isBusy } = cards
  const renderItem = useCallback(
    ({ item }: { item: MyListingItem }) => (
      <MyListingOwnerCard
        item={item}
        size="large"
        isBusy={isBusy(item)}
        onOpen={onOpen}
        onEdit={onEdit}
        onMenu={onMenu}
      />
    ),
    [onOpen, onEdit, onMenu, isBusy],
  )

  if (isLoading) {
    return (
      <View style={[s.list, { paddingTop: topInset + Spacing.space4 }]} testID="my-listings-category-loading">
        <CardSkeletonList />
      </View>
    )
  }

  const errorProps = isError ? getListErrorProps(error, 'تعذر تحميل الإعلانات') : null

  return (
    <Animated.FlatList
      showsVerticalScrollIndicator={false}
      testID="my-listings-category-flat-list"
      {...BROWSE_LIST_VIRTUALIZATION_PROPS}
      onScroll={onScroll}
      scrollEventThrottle={16}
      ListHeaderComponent={
        <>
          {header}
          {isError && data.length > 0 && (
            <StaleDataBanner
              onRetry={onRefresh}
              isRefetching={isRefreshing}
            />
          )}
        </>
      }
      data={data}
      keyExtractor={myListingKey}
      contentContainerStyle={[s.list, { paddingTop: topInset, paddingBottom: getMyListingsBottomPadding(bottomInset) }]}
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={s.footerLoader}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        isError && errorProps ? (
          <EmptyState
            testID="my-listings-category-error-state"
            icon={errorProps.icon}
            iconType="ionicons"
            iconColor={errorProps.iconColor}
            title={errorProps.title}
            subtitle={errorProps.subtitle}
            actionLabel={errorProps.actionLabel}
            onAction={onRefresh}
          />
        ) : (
          <EmptyState
            testID="my-listings-category-empty-state"
            icon="document-text-outline"
            title="لا توجد إعلانات"
            subtitle="لم يتم العثور على أي إعلانات مطابقة للتصنيف أو الفلتر المختار."
            actionLabel="أضف إعلانك الأول"
            actionIcon="add"
            onAction={() => router.push(postEntryRoute())}
          />
        )
      }
      renderItem={renderItem}
    />
  )
}

const s = StyleSheet.create({
  list: {
    paddingHorizontal: Spacing.space4,
    gap: LARGE_CARD_GAP,
  },
  footerLoader: {
    paddingVertical: Spacing.space4,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
