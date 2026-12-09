import React, { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import { QueryClientContext } from '@tanstack/react-query'
import type { ChatRoom } from '../../src/types/listing.types'
import { Defs, RadialGradient, Rect, Stop, Svg } from 'react-native-svg'
import { I18nManager, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { chatApi } from '../../src/api/chat'
import { moderationApi } from '../../src/api/moderation'
import { Colors } from '../../src/constants/colors'
import { Spacing } from '../../src/constants/spacing'
import { PublicProfileTokens } from '../../src/constants/publicProfileTokens'
import { PublicProfileHero } from '../../src/components/profile/public-profile/PublicProfileHero'
import { PublicProfileTabs } from '../../src/components/profile/public-profile/PublicProfileTabs'
import { PublicProfileSectionList } from '../../src/components/profile/public-profile/PublicProfileSectionList'
import { PublicProfileTopBar } from '../../src/components/profile/public-profile/PublicProfileTopBar'
import { ReportSheet } from '../../src/components/moderation'
import { useTermsGateStore } from '../../src/store/termsGateStore'
import { isTermsNotAcceptedError } from '../../src/utils/termsAndContentErrors'
import { SupportHelpButton } from '../../src/components/ui/SupportHelpButton'
import { SkeletonCard } from '../../src/components/ui/SkeletonCard'
import { usePublicProfileCars } from '../../src/hooks/public-profile/usePublicProfileCars'
import { usePublicProfileBuses } from '../../src/hooks/public-profile/usePublicProfileBuses'
import { usePublicProfileEquipment } from '../../src/hooks/public-profile/usePublicProfileEquipment'
import { usePublicProfileParts } from '../../src/hooks/public-profile/usePublicProfileParts'
import { usePublicProfileServices } from '../../src/hooks/public-profile/usePublicProfileServices'
import { PublicProfileListingVertical } from '../../src/hooks/public-profile/publicProfileKeys'
import { usePublicProfile } from '../../src/hooks/useProfile'
import { useSellerReviewSummary } from '../../src/hooks/listing-detail/useSellerReviewSummary'
import { BLOCKED_USERS_QUERY_KEY } from '../../src/hooks/useModeration'
import { loginRoute } from '../../src/navigation/listingRoutes'
import { toExpoHref } from '../../src/components/auth/authRedirect'
import { useAuthStore } from '../../src/store/authStore'
import { toastService, type ActionSheetOption } from '../../src/store/toastStore'
import { UnifiedCardItem } from '../../src/types/unified-card.types'
import { findNewestPublicProfileChatTarget } from '../../src/utils/publicProfileChatTarget'
import {
  BLOCK_CONFIRM_MESSAGE_AR,
  BLOCK_CONFIRM_TITLE_AR,
  USER_BLOCKED_MESSAGE_AR,
  getBlockErrorMessage,
  isUserBlockedError,
} from '../../src/utils/moderationErrors'

export default function PublicProfileScreen() {
  const { userId, autoChat } = useLocalSearchParams<{ userId: string; autoChat?: string }>()
  const insets = useSafeAreaInsets()
  const queryClient = useContext(QueryClientContext)
  const hasAutoChattedRef = useRef(false)
  const [activeTab, setActiveTab] = useState<PublicProfileListingVertical>('car')
  const [reportSheetVisible, setReportSheetVisible] = useState(false)
  const [isBlockedByMe, setIsBlockedByMe] = useState(false)
  const [isBlockBusy, setIsBlockBusy] = useState(false)
  const profileQuery = usePublicProfile(userId)
  const { data: profile, isLoading: profileLoading, isError: profileError, error: profileErrorDetails, refetch: refetchProfile } = profileQuery
  const needsRatingFallback = Boolean(profile && profile.reviewCount === undefined)
  const sellerRatingSummary = useSellerReviewSummary(needsRatingFallback ? userId : undefined)
  const carsQuery = usePublicProfileCars(userId, activeTab === 'car')
  const busesQuery = usePublicProfileBuses(userId, activeTab === 'bus')
  const equipmentQuery = usePublicProfileEquipment(userId, activeTab === 'equipment')
  const partsQuery = usePublicProfileParts(userId, activeTab === 'part')
  const servicesQuery = usePublicProfileServices(userId, activeTab === 'service')
  const activeInventoryQuery = activeTab === 'car' ? carsQuery : activeTab === 'bus' ? busesQuery : activeTab === 'equipment' ? equipmentQuery : activeTab === 'part' ? partsQuery : servicesQuery
  const { user, isLoading: authLoading } = useAuthStore()
  const isOwnProfile = Boolean(user?.id && userId && user.id === userId)

  // Hooks must run on every render, before any early return below (loading/not-found/error states).
  const startChatWithSeller = useCallback(async (replaceNavigation: boolean) => {
    try {
      const target = await findNewestPublicProfileChatTarget(userId)
      if (!target) {
        toastService.show({ kind: 'error', title: 'لم نعثر على إعلان نشط، أعد المحاولة' })
        return
      }
      const response = await chatApi.createRoom(target)
      const createdRoom = response.data
      const conversationId = createdRoom?.id
      if (conversationId) {
        if (queryClient && createdRoom) {
          queryClient.setQueryData<ChatRoom[]>(['chat-rooms'], (old) => {
            if (!Array.isArray(old)) return [createdRoom]
            const exists = old.some((r) => r.id === createdRoom.id)
            return exists ? old.map((r) => (r.id === createdRoom.id ? { ...r, ...createdRoom } : r)) : [createdRoom, ...old]
          })
          void queryClient.invalidateQueries({ queryKey: ['chat-rooms'] })
        }
        const chatParams = {
          id: conversationId,
          ...(profile?.displayName || profile?.username
            ? { otherUserName: profile.displayName || profile.username || undefined }
            : {}),
          ...(profile?.avatarUrl ? { otherUserAvatar: profile.avatarUrl } : {}),
        }
        if (replaceNavigation) {
          router.replace({ pathname: '/chat/[id]', params: chatParams })
        } else {
          router.push({ pathname: '/chat/[id]', params: chatParams })
        }
      } else {
        toastService.show({ kind: 'error', title: 'تعذر فتح المحادثة، أعد المحاولة' })
      }
    } catch (err: unknown) {
      if (isTermsNotAcceptedError(err)) {
        useTermsGateStore.getState().openFromActionError()
        return
      }
      toastService.show({
        kind: 'error',
        title: isUserBlockedError(err) ? USER_BLOCKED_MESSAGE_AR : 'تعذر فتح المحادثة، حاول مرة أخرى',
      })
    }
  }, [profile?.avatarUrl, profile?.displayName, profile?.username, queryClient, userId])

  useEffect(() => {
    if (autoChat !== '1' || !user || isOwnProfile || !profile || hasAutoChattedRef.current) return
    hasAutoChattedRef.current = true
    void startChatWithSeller(true)
  }, [autoChat, isOwnProfile, profile, startChatWithSeller, user])

  const invalidateAfterBlockChange = () => {
    if (!queryClient) return
    void queryClient.invalidateQueries({ queryKey: BLOCKED_USERS_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: ['chat-rooms'] })
    void queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
    if (userId) {
      void queryClient.invalidateQueries({ queryKey: ['user', userId] })
    }
    void queryClient.invalidateQueries({ queryKey: ['public-profile'] })
  }

  const handleConfirmBlock = () => {
    if (!userId || isBlockBusy) return
    toastService.confirm({
      title: BLOCK_CONFIRM_TITLE_AR,
      message: BLOCK_CONFIRM_MESSAGE_AR,
      intent: 'danger',
      confirmLabel: 'حظر',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        setIsBlockBusy(true)
        try {
          await moderationApi.blockUser(userId)
          setIsBlockedByMe(true)
          invalidateAfterBlockChange()
          toastService.show({ kind: 'success', title: 'تم حظر المستخدم بنجاح' })
          router.back()
        } catch (err: unknown) {
          toastService.show({ kind: 'error', title: getBlockErrorMessage(err, 'block') })
        } finally {
          setIsBlockBusy(false)
        }
      },
    })
  }

  const handleUnblock = async () => {
    if (!userId || isBlockBusy) return
    setIsBlockBusy(true)
    try {
      await moderationApi.unblockUser(userId)
      setIsBlockedByMe(false)
      invalidateAfterBlockChange()
      toastService.show({ kind: 'success', title: 'تم إلغاء حظر المستخدم' })
    } catch (err: unknown) {
      toastService.show({ kind: 'error', title: getBlockErrorMessage(err, 'unblock') })
    } finally {
      setIsBlockBusy(false)
    }
  }

  const handleOpenModerationMenu = () => {
    if (!userId || isOwnProfile) return
    const requireAuthOrRun = (fn: () => void) => {
      if (!user) {
        router.push(loginRoute(`/profile/${userId}`))
        return
      }
      fn()
    }

    const options: ActionSheetOption[] = [
      {
        text: 'الإبلاغ عن المستخدم',
        icon: 'flag-outline',
        onPress: () => requireAuthOrRun(() => setReportSheetVisible(true)),
        testID: 'profile-report-user-option',
      },
      isBlockedByMe
        ? {
            text: 'إلغاء الحظر',
            icon: 'checkmark-circle-outline',
            onPress: () => requireAuthOrRun(() => { void handleUnblock() }),
            testID: 'profile-unblock-user-option',
          }
        : {
            text: 'حظر المستخدم',
            icon: 'ban-outline',
            style: 'destructive',
            onPress: () => requireAuthOrRun(handleConfirmBlock),
            testID: 'profile-block-user-option',
          },
    ]

    toastService.showActionSheet({ title: 'خيارات الحساب', options })
  }

  const showProfileMoreMenu = Boolean(profile && !isOwnProfile && userId)

  const background = (
    <>
      <Svg
        testID="public-profile-top-glow"
        width="100%"
        height={PublicProfileTokens.pageTopGlowHeight}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={s.topGlow}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="seller-profile-top-glow-gradient" cx={I18nManager.isRTL ? '94%' : '6%'} cy="0%" r="85%">
            <Stop offset="0%" stopColor={Colors.primary} stopOpacity={0.12} />
            <Stop offset="100%" stopColor={Colors.surfaceAlt} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#seller-profile-top-glow-gradient)" />
      </Svg>
      <PublicProfileTopBar
        topInset={insets.top}
        onBack={() => router.back()}
        onPressMore={showProfileMoreMenu ? handleOpenModerationMenu : undefined}
      />
    </>
  )

  if (profileLoading) {
    return (
      <View style={s.root}>
        {background}
        <View style={[s.loadingContent, { paddingTop: insets.top + PublicProfileTokens.topBarTopOffset + PublicProfileTokens.topBarSize + Spacing.space4 }]}>
          <View style={s.loadingCard} accessibilityRole="progressbar" accessibilityLabel="جارٍ تحميل الملف الشخصي">
            <SkeletonCard fullWidth imageHeight={72} compactBody />
            <Text style={s.loadingText}>جارٍ تحميل الملف الشخصي</Text>
          </View>
        </View>
      </View>
    )
  }

  const isProfileNotFound = isHttpNotFound(profileErrorDetails)
  if (isProfileNotFound || (!profile && !profileError)) {
    return (
      <View style={s.root}>
        {background}
        <View style={[s.stateContent, { paddingTop: insets.top + PublicProfileTokens.topBarTopOffset + PublicProfileTokens.topBarSize }]}>
          <Text style={s.stateText}>الملف الشخصي غير موجود</Text>
        </View>
      </View>
    )
  }

  if (profileError && !profile) {
    return (
      <View style={s.root}>
        {background}
        <View style={[s.stateContent, { paddingTop: insets.top + PublicProfileTokens.topBarTopOffset + PublicProfileTokens.topBarSize }]}>
          <Text style={s.stateText} accessibilityRole="alert">تعذر تحميل الملف الشخصي</Text>
          <TouchableOpacity style={s.retryButton} onPress={() => { void refetchProfile() }} accessibilityRole="button" accessibilityLabel="إعادة المحاولة">
            <Text style={s.retryText}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  if (!profile) return null

  const profileCount = profile._count.listings + profile._count.busListings + profile._count.equipmentListings + profile._count.spareParts + profile._count.carServices
  const isOwner = user?.id === userId
  const action = authLoading ? undefined : isOwner ? 'owner' : profileCount > 0 ? 'visitor' : undefined
  const inventoryItems = activeInventoryQuery?.data?.pages.flatMap((page) => page.data) ?? []

  const handleChat = async () => {
    if (!user) {
      router.push(loginRoute(`/profile/${userId}?autoChat=1`))
      return
    }
    if (isOwner) {
      return
    }
    await startChatWithSeller(false)
  }

  const handleCall = (phone: string) => {
    const cleaned = phone.replace(/[^\d+]/g, '')
    if (cleaned) {
      Linking.openURL(`tel:${cleaned}`).catch(() => {
        toastService.show({ kind: 'error', title: 'تعذر إجراء المكالمة' })
      })
    }
  }

  const handleWhatsApp = (phone: string) => {
    const digits = phone.replace(/\D/g, '')
    if (digits) {
      Linking.openURL(`https://wa.me/${digits}`).catch(() => {
        toastService.show({ kind: 'error', title: 'تعذر فتح واتساب' })
      })
    }
  }

  const inventoryHeader = (
    <>
      {profileError && (
        <View style={s.refreshError}>
          <Text style={s.refreshErrorText}>تعذر تحديث بيانات الملف الشخصي</Text>
          <TouchableOpacity onPress={() => { void refetchProfile() }} accessibilityRole="button" accessibilityLabel="إعادة محاولة تحديث الملف الشخصي">
            <Text style={s.refreshRetryText}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      )}
      <PublicProfileHero
        profile={profile}
        ratingFallback={
          needsRatingFallback
            ? {
                averageRating: sellerRatingSummary.averageRating,
                reviewCount: sellerRatingSummary.reviewCount,
              }
            : undefined
        }
        onOpenReviews={
          userId ? () => router.push(`/reviews/${userId}?type=USER`) : undefined
        }
        onRateSeller={
          !isOwner && userId
            ? () => {
                const target = `/reviews/${userId}?type=USER&write=true`
                if (!user) {
                  router.push(loginRoute(target))
                  return
                }
                router.push(toExpoHref(target))
              }
            : undefined
        }
        action={
          action
            ? {
                kind: action,
                onPress: action === 'owner' ? () => router.push('/profile/edit-profile') : handleChat,
                onCall: handleCall,
                onWhatsApp: handleWhatsApp,
              }
            : undefined
        }
      />
      <PublicProfileTabs counts={profile._count} selected={activeTab} onSelect={setActiveTab} />
    </>
  )

  return (
    <View style={s.root}>
      {background}
      <PublicProfileSectionList
        contentContainerStyle={{
          paddingHorizontal: Spacing.space4,
          paddingTop: insets.top + PublicProfileTokens.topBarTopOffset + PublicProfileTokens.topBarSize + Spacing.space4,
          paddingBottom: Math.max(insets.bottom, Spacing.space4) + Spacing.space4,
        }}
        vertical={activeTab}
        header={inventoryHeader}
        items={inventoryItems}
        isLoading={activeInventoryQuery?.isLoading ?? false}
        isError={activeInventoryQuery?.isError ?? false}
        isRefreshing={Boolean(profileQuery.isRefetching || (activeInventoryQuery?.isRefetching && !activeInventoryQuery.isFetchingNextPage))}
        isFetchingNextPage={activeInventoryQuery?.isFetchingNextPage ?? false}
        hasNextPage={Boolean(activeInventoryQuery?.hasNextPage)}
        onRefresh={() => { void Promise.all([refetchProfile(), activeInventoryQuery?.refetch() ?? Promise.resolve()]) }}
        onRetry={() => {
          if (activeInventoryQuery?.isFetchNextPageError) void activeInventoryQuery.fetchNextPage()
          else void activeInventoryQuery?.refetch()
        }}
        onLoadMore={() => { if (activeInventoryQuery?.hasNextPage) void activeInventoryQuery.fetchNextPage() }}
        onPressItem={(item: UnifiedCardItem) => {
          if (activeTab === 'car') router.push({ pathname: '/cars/[id]', params: { id: item.id } })
          if (activeTab === 'bus') router.push({ pathname: '/buses/[id]', params: { id: item.id } })
          if (activeTab === 'equipment') router.push({ pathname: '/equipment/[id]', params: { id: item.id } })
          if (activeTab === 'part') router.push({ pathname: '/parts/[id]', params: { id: item.id } })
          if (activeTab === 'service') router.push({ pathname: '/services/[id]', params: { id: item.id } })
        }}
        footer={<SupportHelpButton variant="outline" style={s.supportButton} />}
      />
      {userId ? (
        <ReportSheet
          visible={reportSheetVisible}
          targetType="USER"
          targetId={userId}
          onClose={() => setReportSheetVisible(false)}
        />
      ) : null}
    </View>
  )
}

function isHttpNotFound(error: unknown): boolean {
  if (!error || typeof error !== 'object' || !('response' in error)) return false
  const response = error.response
  return Boolean(response && typeof response === 'object' && 'status' in response && response.status === 404)
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.surfaceAlt },
  topGlow: { position: 'absolute', top: 0, start: 0, end: 0, height: PublicProfileTokens.pageTopGlowHeight },
  loadingContent: { flex: 1, paddingHorizontal: Spacing.space4 },
  loadingCard: { minHeight: 140, backgroundColor: Colors.white, borderRadius: PublicProfileTokens.heroRadius, borderWidth: 1, borderColor: Colors.border, justifyContent: 'center', gap: Spacing.space3, padding: Spacing.space3 },
  loadingText: { fontFamily: 'Almarai_400Regular', fontSize: 14, lineHeight: 20, color: Colors.textMuted },
  stateContent: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.space3, paddingHorizontal: Spacing.space4 },
  stateText: { fontFamily: 'Almarai_700Bold', color: Colors.text, fontSize: 16, lineHeight: 24, textAlign: 'center', writingDirection: 'rtl' },
  retryButton: { minHeight: Spacing.touch, minWidth: 120, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.space4, borderRadius: PublicProfileTokens.actionRadius, backgroundColor: Colors.primary },
  retryText: { fontFamily: 'Almarai_700Bold', fontSize: 14, lineHeight: 20, color: Colors.white },
  refreshError: { marginBottom: Spacing.space3, padding: Spacing.space3, borderRadius: PublicProfileTokens.statsRadius, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, gap: Spacing.space2 },
  refreshErrorText: { fontFamily: 'Almarai_400Regular', fontSize: 13, lineHeight: 20, color: Colors.textMuted, textAlign: 'center', writingDirection: 'rtl' },
  refreshRetryText: { fontFamily: 'Almarai_700Bold', fontSize: 14, lineHeight: 20, color: Colors.primary, textAlign: 'center', writingDirection: 'rtl' },
  supportButton: { marginHorizontal: 0, marginTop: Spacing.space2 },
})
