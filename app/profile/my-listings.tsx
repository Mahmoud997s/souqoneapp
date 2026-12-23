import React from 'react'
import { View, StyleSheet, TouchableOpacity } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { postEntryRoute } from '../../src/navigation/listingRoutes'
import { GlassNavBar } from '../../src/components/ui/GlassNavBar'
import { DeletionScheduledBanner } from '../../src/components/profile/DeletionScheduledBanner'
import { MyListingsVisualFilters } from '../../src/components/profile/MyListingsVisualFilters'
import { MyListingsAllView } from '../../src/components/profile/my-listings/MyListingsAllView'
import { MyListingsCategoryView } from '../../src/components/profile/my-listings/MyListingsCategoryView'
import { Colors } from '../../src/constants/colors'
import { MY_LISTINGS_FAB_SIZE, MY_LISTINGS_FAB_BOTTOM_OFFSET } from '../../src/constants/myListingsLayout'
import { useMyListingsScreen } from '../../src/hooks/useMyListingsScreen'
import { useScrollAwareNav } from '../../src/hooks/useScrollAwareNav'
import { createShadow } from '../../src/constants/shadows'
import { Spacing } from '../../src/constants/spacing'

export default function MyListingsScreen() {
  const insets = useSafeAreaInsets()
  const screen = useMyListingsScreen()
  const { scrollHandler } = useScrollAwareNav()

  const list = {
    isLoading: screen.isLoading,
    isError: screen.isError,
    error: screen.error,
    isRefreshing: screen.isRefreshing,
    onRefresh: screen.handleRefresh,
    cards: screen.cards,
    bottomInset: insets.bottom,
    topInset: insets.top + 52,
    onScroll: scrollHandler,
    // Scrolls away with the listings.
    header: (
      <>
        <DeletionScheduledBanner style={s.banner} />
        <MyListingsVisualFilters
          activeCategory={screen.activeCategory}
          activeSubFilter={screen.activeSubFilter}
          onSelectCategory={screen.handleSelectCategory}
          onSelectSubFilter={screen.setActiveSubFilter}
          counts={screen.categoryCounts}
        />
      </>
    ),
  }

  return (
    <View style={s.root}>
      {/* The list is as tall as the screen, so its cards pass behind the glass bar. */}
      {screen.activeCategory === 'all' ? (
        <MyListingsAllView
          {...list}
          groupedSections={screen.groupedSections}
          onSelectCategory={screen.handleSelectCategory}
        />
      ) : (
        <MyListingsCategoryView
          {...list}
          data={screen.filteredData}
          isFetchingNextPage={screen.isFetchingNextPage}
          hasNextPage={screen.hasNextPage}
          fetchNextPage={screen.fetchNextPage}
        />
      )}

      <GlassNavBar
        appearance="home"
        title="إعلاناتي"
        paddingTop={insets.top}
        onBackPress={() => router.back()}
        actions={[
          { icon: 'chatbubble-outline', onPress: () => router.push('/(tabs)/chat'), accessibilityLabel: 'الرسائل' },
          { icon: 'notifications-outline', onPress: () => router.push('/profile/notifications'), accessibilityLabel: 'الإشعارات' },
        ]}
      />

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        testID="my-listings-fab"
        style={[s.fab, { bottom: insets.bottom + MY_LISTINGS_FAB_BOTTOM_OFFSET }]}
        activeOpacity={0.8}
        onPress={() => router.push(postEntryRoute())}
      >
        <Ionicons name="add" size={24} color={Colors.white} />
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.homeBg,
  },
  banner: {
    marginTop: Spacing.space3,
    marginBottom: 0,
    marginHorizontal: Spacing.space4,
  },
  fab: {
    position: 'absolute',
    left: 20, // Bottom-left in RTL
    width: MY_LISTINGS_FAB_SIZE,
    height: MY_LISTINGS_FAB_SIZE,
    borderRadius: MY_LISTINGS_FAB_SIZE / 2,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...createShadow({ color: Colors.primary, offsetY: 4, opacity: 0.3, radius: 8, elevation: 6, tintAndroid: true }),
  },
})
