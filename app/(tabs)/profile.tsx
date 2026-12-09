import React from 'react'
import { View, StyleSheet, ScrollView, StatusBar } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SupportHelpButton } from '../../src/components/ui/SupportHelpButton'
import { useProfileOverview } from '../../src/hooks/useProfileOverview'
import { GlassNavBar } from '../../src/components/ui/GlassNavBar'
import { ProfileHeroCard } from '../../src/components/profile/ProfileHeroCard'
import { DeletionScheduledBanner } from '../../src/components/profile/DeletionScheduledBanner'
import { ProfilePremiumBanner } from '../../src/components/profile/ProfilePremiumBanner'
import { ProfileSectionCard } from '../../src/components/profile/ProfileSectionCard'
import { ProfileLogoutSection } from '../../src/components/profile/ProfileLogoutSection'
import { AdminEntrySection } from '../../src/components/admin'
import { StaleDataBanner } from '../../src/components/listing-detail/StaleDataBanner'
import { FEATURES } from '../../src/constants/features'
import { Colors } from '../../src/constants/colors'

export default function ProfileScreen() {
  const insets = useSafeAreaInsets()
  const {
    user,
    locationName,
    displayName,
    handle,
    avatarUrl,
    firstLetter,
    listingsCount,
    favoritesCount,
    handleBack,
    handleLogout,
    activitiesItems,
    accountItems,
    isStaleError,
    isRefreshing,
    handleRetryProfile,
  } = useProfileOverview()

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" />

      {/* ── Fixed Top Navigation Bar ── */}
      <GlassNavBar
        appearance="home"
        title="الملف الشخصي"
        paddingTop={insets.top}
        onBackPress={handleBack}
        actions={[
          { icon: 'chatbubble-outline', onPress: () => router.push('/(tabs)/chat' as any), accessibilityLabel: 'الرسائل والمحادثات' },
          { icon: 'notifications-outline', onPress: () => router.push('/profile/notifications' as any), accessibilityLabel: 'الإشعارات' },
          { icon: 'create-outline', onPress: () => router.push('/profile/edit-profile' as any), accessibilityLabel: 'تعديل الملف الشخصي' },
        ]}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          s.content,
          {
            paddingTop: insets.top + 66,
            paddingBottom: Math.max(insets.bottom, 16) + 12,
          },
        ]}
      >
        {/* ── Scheduled Deletion Banner ── */}
        <DeletionScheduledBanner />

        {/* ── Stale Data Banner (when profile refresh or listings query fails) ── */}
        {isStaleError && (
          <View style={s.staleBannerWrapper} testID="profile-stale-banner">
            <StaleDataBanner onRetry={handleRetryProfile} isRefetching={isRefreshing} />
          </View>
        )}

        {/* ── User Profile Card ── */}
        <ProfileHeroCard
          displayName={displayName}
          handle={handle}
          avatarUrl={avatarUrl}
          firstLetter={firstLetter}
          isVerified={user?.isVerified}
          listingsCount={listingsCount}
          favoritesCount={favoritesCount}
          locationName={locationName}
        />

        {/* ── Subscription Card ── */}
        {FEATURES.PAYMENTS_ENABLED && <ProfilePremiumBanner />}

        {/* ── Section 1: النشاط والإعلانات ── */}
        <ProfileSectionCard title="نشاطي وإعلاناتي" items={activitiesItems} />

        {/* ── Section 3: الحساب والأمان ── */}
        <ProfileSectionCard title="الحساب والإعدادات" items={accountItems} />

        {/* ── Section 4: الإدارة والإشراف (Staff Only) ── */}
        <AdminEntrySection userRole={user?.role} />

        {/* ── Logout Button & Version ── */}
        <ProfileLogoutSection onLogout={handleLogout} />

        {/* ── Support & Help Button (Last item pushed to bottom when space exists, N7) ── */}
        <View testID="profile-help-bottom-wrap" style={s.bottomHelpWrap}>
          <SupportHelpButton style={{ marginHorizontal: 0, marginTop: 4, marginBottom: 10 }} />
        </View>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.slateSurface,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
  },
  bottomHelpWrap: {
    marginTop: 'auto',
  },
  staleBannerWrapper: {
    marginBottom: 12,
  },
})
