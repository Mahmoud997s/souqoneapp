import React from 'react'
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native'
import { router, type Href } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useProfileOverview } from '../../src/hooks/useProfileOverview'
import { useUnreadNotificationsCount } from '../../src/hooks/useProfile'
import { PageTitle, PageTitleButton } from '../../src/components/navigation/PageTitle'
import { ProfileHeroCard } from '../../src/components/profile/ProfileHeroCard'
import { DeletionScheduledBanner } from '../../src/components/profile/DeletionScheduledBanner'
import { ProfilePremiumBanner } from '../../src/components/profile/ProfilePremiumBanner'
import { AccountFooter } from '../../src/components/profile/AccountFooter'
import { AdminEntrySection } from '../../src/components/admin'
import { ListCard } from '../../src/components/ui/ListCard'
import { ListRow, ListRowSkeleton } from '../../src/components/ui/ListRow'
import { StaleDataBanner } from '../../src/components/ui/StaleDataBanner'
import { FEATURES } from '../../src/constants/features'
import { Spacing } from '../../src/constants/spacing'
import { whiteBarSpace } from '../../src/constants/whiteBar'
import { openSupportMail } from '../../src/utils/openSupportMail'

const open = (path: string) => () => router.push(path as Href)

export default function ProfileScreen() {
  const insets = useSafeAreaInsets()
  const unread = useUnreadNotificationsCount()
  const {
    user,
    displayName,
    handle,
    avatarUrl,
    firstLetter,
    locationName,
    listingsCount,
    favoritesCount,
    averageRating,
    reviewCount,
    operator,
    handleLogout,
    isStaleError,
    isRefreshing,
    handleRetryProfile,
  } = useProfileOverview()

  const openReviews = open(`/reviews/${user?.id}?type=USER`)

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <PageTitle
        title="حسابي"
        action={
          <PageTitleButton
            testID="profile-notifications"
            icon="notifications-outline"
            label="الإشعارات"
            count={unread}
            onPress={open('/profile/notifications')}
          />
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.content, { paddingBottom: whiteBarSpace(insets.bottom) }]}
      >
        <DeletionScheduledBanner style={s.flush} />

        {isStaleError && (
          <View testID="profile-stale-banner">
            <StaleDataBanner onRetry={handleRetryProfile} isRefetching={isRefreshing} />
          </View>
        )}

        <ProfileHeroCard
          displayName={displayName}
          handle={handle}
          avatarUrl={avatarUrl}
          firstLetter={firstLetter}
          isVerified={user?.isVerified}
          locationName={locationName}
          listingsCount={listingsCount}
          favoritesCount={favoritesCount}
          averageRating={averageRating}
          reviewCount={reviewCount}
          onEdit={open('/profile/edit-profile')}
          onListings={open('/profile/my-listings')}
          onFavorites={open('/profile/favorites')}
          onReviews={openReviews}
          onPublicProfile={open(`/profile/${user?.id}`)}
        />

        {FEATURES.PAYMENTS_ENABLED && <ProfilePremiumBanner />}

        <ListCard>
          <ListRow testID="account-row-listings" icon="grid-outline" title="إعلاناتي" value={listingsCount} onPress={open('/profile/my-listings')} />
          <ListRow testID="account-row-favorites" icon="heart-outline" title="المفضلة" value={favoritesCount} onPress={open('/profile/favorites')} />
          <ListRow testID="account-row-reviews" icon="star-outline" title="تقييماتي" onPress={openReviews} />
          {operator.isLoading ? (
            <ListRowSkeleton />
          ) : operator.id ? (
            <ListRow
              testID="account-row-operator"
              icon="construct-outline"
              title="ملفي كمشغّل"
              subtitle="بطاقتك المهنية"
              onPress={open(`/equipment/operators/${operator.id}`)}
            />
          ) : (
            <ListRow testID="account-row-register-operator" icon="add-circle-outline" title="سجّل كمشغّل معدات" onPress={open('/equipment/operators/add')} />
          )}
        </ListCard>

        <ListCard>
          <ListRow testID="account-row-settings" icon="settings-outline" title="الإعدادات" onPress={open('/profile/settings')} />
          <ListRow testID="account-row-support" icon="help-circle-outline" title="الدعم الفني" onPress={openSupportMail} />
        </ListCard>

        <AdminEntrySection userRole={user?.role} />

        <AccountFooter onLogout={handleLogout} />
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: Spacing.space4, paddingTop: Spacing.space1, gap: Spacing.space3 },
  flush: { marginBottom: 0 },
})
