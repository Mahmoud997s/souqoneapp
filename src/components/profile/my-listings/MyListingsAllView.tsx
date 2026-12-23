import React from 'react'
import {
  View,
  StyleSheet,
  RefreshControl,
  type ScrollViewProps,
} from 'react-native'
import Animated from 'react-native-reanimated'
import { router } from 'expo-router'
import { postEntryRoute } from '../../../navigation/listingRoutes'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { getMyListingsBottomPadding } from '../../../constants/myListingsLayout'
import { EmptyState } from '../../ui/EmptyState'
import { getListErrorProps } from '../../../utils/getListErrorProps'
import type { MyListingCardHandlers } from '../../../types/my-listings.types'
import type { GroupedSectionData } from '../../../constants/myListingsSections'
import { MyListingSectionSlider } from './MyListingSectionSlider'
import { MyListingsRowsSkeleton } from './MyListingsRowsSkeleton'
import { StaleDataBanner } from '../../listing-detail/StaleDataBanner'

interface MyListingsAllViewProps {
  groupedSections: GroupedSectionData[]
  isLoading: boolean
  isError?: boolean
  error?: unknown
  isRefreshing: boolean
  onRefresh: () => void
  onSelectCategory: (categoryId: string) => void
  cards: MyListingCardHandlers
  bottomInset: number
  topInset: number
  onScroll?: ScrollViewProps['onScroll']
  header?: React.ReactElement | null
}

export function MyListingsAllView({
  groupedSections,
  isLoading,
  isError,
  error,
  isRefreshing,
  onRefresh,
  onSelectCategory,
  cards,
  bottomInset,
  topInset,
  onScroll,
  header,
}: MyListingsAllViewProps) {
  if (isLoading) {
    return (
      <View style={{ paddingTop: topInset + Spacing.space4 }} testID="my-listings-loading">
        <MyListingsRowsSkeleton />
      </View>
    )
  }

  const hasAnyItems = groupedSections.some((sec) => sec.items.length > 0)

  if (!hasAnyItems) {
    const errorProps = isError ? getListErrorProps(error, 'تعذر تحميل الإعلانات') : null

    return (
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        testID="my-listings-empty-scroll"
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[s.emptyScroll, { paddingTop: topInset, paddingBottom: getMyListingsBottomPadding(bottomInset) }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {header}
        <View style={s.emptyStateWrapper} testID="my-listings-empty-wrapper">
          {isError && errorProps ? (
            <EmptyState
              testID="my-listings-error-state"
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
              testID="my-listings-empty-state"
              icon="document-text-outline"
              title="لا توجد إعلانات"
              subtitle="لم يتم العثور على أي إعلانات مطابقة للتصنيف أو الفلتر المختار."
              actionLabel="أضف إعلانك الأول"
              actionIcon="add"
              onAction={() => router.push(postEntryRoute())}
            />
          )}
        </View>
      </Animated.ScrollView>
    )
  }

  return (
    <Animated.ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[s.contentContainer, { paddingTop: topInset, paddingBottom: getMyListingsBottomPadding(bottomInset) }]}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
    >
      {header}
      {isError && (
        <StaleDataBanner
          onRetry={onRefresh}
          isRefetching={isRefreshing}
        />
      )}
      {groupedSections.map((section) => (
        <MyListingSectionSlider
          key={section.config.entityType}
          config={section.config}
          items={section.items}
          onSelectCategory={onSelectCategory}
          cards={cards}
        />
      ))}
    </Animated.ScrollView>
  )
}

const s = StyleSheet.create({
  contentContainer: {},
  emptyScroll: {
    flexGrow: 1,
  },
  emptyStateWrapper: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.space5,
    minHeight: 280,
  },
})
