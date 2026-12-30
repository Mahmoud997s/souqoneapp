import React, { useCallback, useMemo, useState } from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CardLink } from '../../../components/cards/CardLink'
import { CardSkeletonList } from '../../../components/cards/CardSkeletonList'
import { LARGE_CARD_GAP } from '../../../components/cards/largeCardLayout'
import { ReportSheet } from '../../../components/moderation'
import { PageTitle, PageTitleButton } from '../../../components/navigation/PageTitle'
import { LoadFailure } from '../../../components/states/LoadFailure'
import { MoreAdsError, MoreAdsLoading } from '../../../components/states/MoreAds'
import { StateBlock } from '../../../components/states/StateBlock'
import { ListCard } from '../../../components/ui/ListCard'
import { ListRow } from '../../../components/ui/ListRow'
import { PillRow } from '../../../components/ui/PillRow'
import { StaleDataBanner } from '../../../components/ui/StaleDataBanner'
import { STAYS_PUT } from '../../../constants/listPosition'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import type { PublicProfileListingVertical } from '../../../hooks/public-profile/publicProfileKeys'
import { usePublicProfile } from '../../../hooks/useProfile'
import { toExpoHref } from '../../../navigation/authRedirect'
import { detailRoute, loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { cardKey } from '../../../utils/cardItemHelpers'
import { getDetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'
import { SellerHeroCard } from '../components/SellerHeroCard'
import { SellerUnavailable } from '../components/SellerUnavailable'
import { useSellerContact } from '../hooks/useSellerContact'
import { useSellerInventory } from '../hooks/useSellerInventory'
import { useSellerMenu } from '../hooks/useSellerMenu'
import { SELLER_SECTIONS } from '../model/seller'

function renderAd({ item }: { item: UnifiedCardItem }) {
  return <CardLink item={item} seller="hidden" />
}

function Gap() {
  return <View style={s.gap} />
}

const editProfile = () => router.push('/profile/edit-profile')

export function SellerPage({ userId, autoChat }: { userId: string; autoChat: boolean }) {
  const insets = useSafeAreaInsets()
  const profileQuery = usePublicProfile(userId)
  const profile = profileQuery.data
  const viewerId = useAuthStore((state) => state.user?.id)
  const isAuthLoading = useAuthStore((state) => state.isLoading)
  const isOwner = viewerId === userId
  const [section, setSection] = useState<PublicProfileListingVertical>('car')
  const inventory = useSellerInventory(userId, section)
  const { chat, call, whatsApp } = useSellerContact({
    userId,
    operatorListingId: profile?.operatorListingId,
    canChat: Boolean(profile) && !isOwner,
    autoChat,
  })
  const menu = useSellerMenu(userId, profile?.isBlockedByMe ?? false)

  const openReviews = useCallback(() => router.push(`/reviews/${userId}?type=USER`), [userId])
  const rate = useCallback(() => {
    const target = `/reviews/${userId}?type=USER&write=true`
    router.push(viewerId ? toExpoHref(target) : loginRoute(target))
  }, [userId, viewerId])

  const viewer = isAuthLoading ? undefined : isOwner ? 'owner' : 'visitor'
  const counts = profile?._count
  const pills = useMemo(
    () => (counts ? SELLER_SECTIONS.map(({ key, label, countKey }) => ({ key, label, count: counts[countKey] ?? 0 })) : []),
    [counts],
  )

  // A page that was read can be gone since: the account is closed or hidden.
  const isGone = getDetailErrorKind(profileQuery.error) === 'notFound'
  const shown = isGone ? undefined : profile

  const bar = (
    <View style={{ paddingTop: insets.top }}>
      <PageTitle
        title="ملف البائع"
        onBack={() => router.back()}
        backTestID="public-profile-back"
        action={
          shown && !isOwner ? (
            <PageTitleButton icon="ellipsis-vertical" label="خيارات إضافية" onPress={menu.openMenu} testID="public-profile-more-btn" />
          ) : null
        }
      />
    </View>
  )

  if (!shown) {
    return (
      <View style={s.root}>
        {bar}
        <SellerUnavailable
          isLoading={profileQuery.isLoading}
          isMissing={isGone || !profileQuery.isError}
          error={profileQuery.error}
          onRetry={() => void profileQuery.refetch()}
          onBack={() => router.back()}
        />
      </View>
    )
  }

  const { operatorListingId } = shown
  const header = (
    <View style={s.header}>
      {profileQuery.isError ? (
        <StaleDataBanner message="تعذر تحديث بيانات الملف الشخصي" onRetry={() => void profileQuery.refetch()} />
      ) : null}
      <SellerHeroCard
        profile={shown}
        viewer={viewer}
        onEdit={editProfile}
        onChat={chat}
        onCall={call}
        onWhatsApp={whatsApp}
        onReviews={openReviews}
        onRate={rate}
      />
      {operatorListingId ? (
        <ListCard>
          <ListRow
            testID="public-profile-operator-row"
            icon="construct-outline"
            title="بطاقة المشغّل"
            onPress={() => router.push(detailRoute('OPERATOR_LISTING', operatorListingId))}
          />
        </ListCard>
      ) : null}
      <PillRow testID="public-profile-sections" pills={pills} selected={section} onSelect={setSection} />
    </View>
  )

  const empty = inventory.isLoading ? (
    <View accessibilityRole="progressbar" accessibilityLabel="جارٍ تحميل الإعلانات">
      <CardSkeletonList />
    </View>
  ) : inventory.isError ? (
    <LoadFailure testID="public-profile-ads-failed" error={inventory.error} title="تعذر تحميل الإعلانات" onRetry={inventory.retry} />
  ) : (
    <StateBlock
      testID="public-profile-no-ads"
      art="empty"
      title={SELLER_SECTIONS.find(({ key }) => key === section)?.empty ?? ''}
      text="ستظهر الإعلانات الجديدة هنا."
    />
  )

  const footer = inventory.isLoadingMore ? (
    <MoreAdsLoading testID="public-profile-more-loading" label="جارٍ تحميل الإعلانات" />
  ) : inventory.isError && inventory.items.length > 0 ? (
    <MoreAdsError
      testID="public-profile-more-failed"
      notice={{ title: 'تعذر تحميل الإعلانات', text: 'حاول مرة أخرى.' }}
      retryLabel="إعادة المحاولة"
      onRetry={inventory.retry}
    />
  ) : null

  return (
    <View style={s.root}>
      {bar}
      <FlashList
        testID="public-profile-list"
        maintainVisibleContentPosition={STAYS_PUT}
        data={inventory.items}
        keyExtractor={cardKey}
        renderItem={renderAd}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        onEndReached={inventory.loadMore}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching || inventory.isRefetching}
            onRefresh={() => void Promise.all([profileQuery.refetch(), inventory.refetch()])}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: Spacing.space4,
          paddingTop: Spacing.space1,
          paddingBottom: Math.max(insets.bottom, Spacing.space4) + Spacing.space4,
        }}
      />
      <ReportSheet visible={menu.isReporting} targetType="USER" targetId={userId} onClose={menu.closeReport} />
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.page },
  header: { gap: Spacing.space3, paddingBottom: Spacing.space3 },
  gap: { height: LARGE_CARD_GAP },
})
