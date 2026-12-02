import React, { useState, useMemo, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Linking,
  Share,
  RefreshControl,
} from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  FadeInDown,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter, router as globalRouter } from 'expo-router'
import { startEdit } from '../../navigation/listingRoutes'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { Shadows } from '../../constants/shadows'
import { TopBarTokens, DetailLayoutTokens } from '../../constants/topBarTokens'
import { lineHeightFor } from '../../constants/typography'
import { SUPPORT_MAILTO } from '../../constants/support'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import { servicesApi } from '../../api/services'
import { useServiceWizardStore } from '../../store/serviceWizardStore'
import { assertOwnerHasPhoneForEdit } from '../../utils/assertOwnerHasPhoneForEdit'
import { useAppReducedMotion } from '../../utils/listing-detail/useAppReducedMotion'

// Hooks
import { useServiceDetail } from './hooks/useServiceDetail'
import { useDetailRefresh } from '../../hooks/listing-detail/useDetailRefresh'
import { invalidateServiceListingQueries } from './hooks/serviceQueryKeys'
import { useFavoriteToggle } from '../../hooks/listing-detail/useFavoriteToggle'
import { useListingContact } from '../../hooks/listing-detail/useListingContact'
import { buildShareMessage } from '../../hooks/listing-detail/useShareListing'
import {
  useVerticalSimilarListings,
  type SimilarServiceItem,
} from '../../hooks/listing-detail/useSimilarListings'
import { mapServiceToCard } from '../../utils/mappers'

// Presentational Components
import {
  DetailTopBar,
  DetailLocationMap,
  DetailStaleBanner,
} from '../../components/listing-detail'
import {
  getDetailErrorKind,
  getMutationErrorMessage,
} from '../../utils/listing-detail/getDetailErrorKind'
import { ImageGallery } from '../../components/listing-detail/ImageGallery'
import { ImageViewerModal } from '../../components/listing-detail/ImageViewerModal'
import { ListingDescription } from '../../components/listing-detail/ListingDescription'
import { SellerCard } from '../../components/listing-detail/SellerCard'
import { SellerRatingBlock } from '../../components/listing-detail/SellerRatingBlock'
import {
  SimilarListingsGrid,
  SimilarListingCard,
} from '../../components/listing-detail/SimilarListingsGrid'
import { SafetyTips } from '../../components/listing-detail/SafetyTips'
import { SupportButton } from '../../components/listing-detail/SupportButton'
import { ModerationHiddenBanner, ReportListingRow } from '../../components/moderation'
import { extractModerationHiddenInfo } from '../../utils/moderationErrors'
import { DetailStates, DetailStateKind } from '../../components/listing-detail/DetailStates'
import {
  ContactActions,
  type ContactAvailability,
} from '../../components/listing-detail/ContactActions'
import {
  OwnerManageBar,
  type OwnerAction,
  type OwnerActionId,
  type OwnerBusyAction,
} from '../../components/listing-detail/OwnerManageBar'

// Service-Specific Presentational Components & Constants
import {
  ServicePriceHeader,
  ServiceSpecializations,
  ServiceScheduleCard,
  ServiceWebsiteCard,
} from './components'
import {
  SERVICE_CUSTOMER_SAFETY_TIPS_TITLE,
  SERVICE_CUSTOMER_SAFETY_TIPS,
  SERVICE_PROVIDER_SAFETY_TIPS_TITLE,
  SERVICE_PROVIDER_SAFETY_TIPS,
} from './constants/serviceSafetyTips'
import type { SellerView, GalleryImage } from '../../types/listingDetail.types'

export interface ServiceDetailScreenProps {
  id: string
}

const OWNER_ACTIONS: OwnerAction[] = [
  {
    id: 'edit',
    label: 'تعديل',
    tone: 'primary',
    icon: 'create-outline',
    requiresConfirm: false,
  },
  {
    id: 'delete',
    label: 'حذف',
    tone: 'danger',
    icon: 'trash-outline',
    requiresConfirm: true,
    confirmTitle: 'حذف الإعلان',
    confirmMessage: 'هل أنت متأكد من حذف هذا الإعلان؟ لا يمكن التراجع عن هذا الإجراء.',
    confirmLabel: 'نعم، احذف',
  },
]

/**
 * ServiceDetailScreen
 * Modern car service detail screen adhering to the shared listing-detail architecture.
 * Provides full parity with Cars, Buses, and Equipment screens.
 */
export function ServiceDetailScreen({ id }: ServiceDetailScreenProps) {
  const insets = useSafeAreaInsets()
  const router = typeof useRouter === 'function' ? useRouter() : globalRouter
  let queryClient: QueryClient | null = null
  try {
    queryClient = useQueryClient()
  } catch {
    queryClient = null
  }
  const { user } = useAuthStore()

  // 1. Data Query
  const { state, vm, raw, refetch, isRefetchError, error } = useServiceDetail(id)
  const { refreshing, onRefresh } = useDetailRefresh(refetch)

  // 2. Ownership
  const isOwner = Boolean(user && vm && user.id === vm.seller.id)
  const moderationInfo = extractModerationHiddenInfo(raw)

  // 3. UI Local State
  const [galleryIndex, setGalleryIndex] = useState<number>(0)
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false)
  const [ownerBusyAction, setOwnerBusyAction] = useState<OwnerBusyAction>(null)
  const ownerBusyRef = useRef<OwnerBusyAction>(null)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [similarPage, setSimilarPage] = useState<number>(1)

  // Filter specializations by in-page search query
  const filteredSpecializations = useMemo(() => {
    if (!vm?.specializations) return []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return vm.specializations
    return vm.specializations.filter((spec) =>
      spec.toLowerCase().includes(q)
    )
  }, [vm?.specializations, searchQuery])

  // 4. Shared Foundation Hooks
  const favoriteToggle = useFavoriteToggle('CAR_SERVICE', id, false, {
    redirectPath: `/services/${id}`,
    title: vm?.title,
  })
  const contact = useListingContact(
    'CAR_SERVICE',
    id,
    `/services/${id}`,
    vm?.title,
  )
  const similarListings = useVerticalSimilarListings('service', id)

  const handleShare = async () => {
    try {
      const message = buildShareMessage(vm?.title ?? 'إعلان خدمة سيارات', id)
      await Share.share({ message })
    } catch {
      // Non-fatal
    }
  }

  // 5. Scroll Tracker & Animations
  const scrollY = useSharedValue(0)
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y
    },
  })

  const shouldReduceMotion = useAppReducedMotion()

  const heroParallaxStyle = useAnimatedStyle(() => {
    if (shouldReduceMotion) return {}
    return {
      transform: [
        {
          translateY: scrollY.value > 0 ? scrollY.value * 0.18 : 0,
        },
      ],
    }
  })

  const getEnteringAnimation = (index: number) => {
    if (shouldReduceMotion) return undefined
    return FadeInDown.delay(index * 45).duration(280)
  }

  // Gallery images adapter
  const galleryImages = useMemo<GalleryImage[]>(
    () =>
      (vm?.images ?? []).map((imgUrl, idx) => ({
        id: `${vm?.id ?? 'img'}-${idx}`,
        url: imgUrl,
        order: idx,
        isPrimary: idx === 0,
      })),
    [vm?.id, vm?.images],
  )

  // 6. Navigation Helpers
  const goBackSafely = () => {
    if (typeof router.canGoBack === 'function' && router.canGoBack()) {
      router.back()
    } else if (typeof router.back === 'function') {
      router.back()
    } else {
      router.push('/')
    }
  }

  const handleSearchSubmit = (text: string) => {
    router.push({
      pathname: '/services/browse',
      params: { q: text },
    })
  }

  const handleSupportPress = () => {
    Linking.openURL(SUPPORT_MAILTO).catch(() => {
      toastService.show({ kind: 'error', title: 'تعذر فتح تطبيق البريد' })
    })
  }

  const handleSellerProfilePress = (sellerId: string) => {
    router.push(`/profile/${sellerId}`)
  }

  // 7. Owner Actions Handler
  const handleOwnerAction = async (actionId: OwnerActionId) => {
    if (actionId === 'edit') {
      const hasPhone = Boolean(
        user?.phone?.trim() ||
          raw?.contactPhone?.trim(),
      )
      if (!hasPhone) {
        if (!assertOwnerHasPhoneForEdit()) {
          return
        }
      }

      if (raw) {
        router.push(startEdit('CAR_SERVICE', raw))
      } else {
        router.push('/services/new')
      }
      return
    }

    if (actionId === 'delete') {
      if (ownerBusyRef.current !== null) return
      toastService.confirm({
        title: 'حذف الإعلان',
        message: 'هل أنت متأكد من حذف هذا الإعلان؟ لا يمكن التراجع عن هذا الإجراء.',
        intent: 'danger',
        confirmLabel: 'حذف',
        cancelLabel: 'إلغاء',
        onConfirm: async () => {
          if (ownerBusyRef.current !== null) return
          ownerBusyRef.current = 'delete'
          setOwnerBusyAction('delete')
          try {
            await servicesApi.remove(id)
            if (queryClient) {
              await invalidateServiceListingQueries(queryClient, id, {
                removeDetail: true,
              })
            }
            toastService.show({ kind: 'success', title: 'تم حذف الإعلان' })
            goBackSafely()
          } catch (err: unknown) {
            const errorMsg = getMutationErrorMessage(err, 'فشل حذف الإعلان')
            toastService.show({ kind: 'error', title: errorMsg })
          } finally {
            ownerBusyRef.current = null
            setOwnerBusyAction(null)
          }
        },
      })
    }
  }

  // 8. Contact Availability
  const getContactAvailability = (): ContactAvailability => {
    if (
      !vm ||
      isOwner ||
      vm.status === 'ARCHIVED' ||
      vm.status === 'SUSPENDED'
    ) {
      return { mode: 'hidden' }
    }
    if (!vm.whatsappEnabled) {
      return { mode: 'noWhatsapp' }
    }
    return { mode: 'full' }
  }

  const contactAvailability = getContactAvailability()

  // 9. Non-Ready States
  if (state !== 'ready' || !vm) {
    const errorKind = getDetailErrorKind(error)
    const kind: DetailStateKind =
      state === 'loading'
        ? 'loading'
        : state === 'notFound' || errorKind === 'notFound'
        ? 'notFound'
        : errorKind === 'offline' || errorKind === 'timeout' || errorKind === 'serverError'
        ? errorKind
        : 'error'

    return (
      <View style={s.rootContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={Colors.white}
          translucent
        />
        <DetailStates
          kind={kind}
          onRetry={refetch}
          onBack={goBackSafely}
        />
      </View>
    )
  }

  const sellerCardData: SellerView = {
    id: vm.seller.id,
    name: vm.seller.name,
    username: vm.seller.username,
    avatarUrl: vm.seller.avatarUrl,
    isVerified: vm.seller.isVerified,
    memberSinceLabel: vm.seller.memberSinceLabel ?? '',
  }

  const hasBottomBar = isOwner || contactAvailability.mode !== 'hidden'
  const locationText = vm.location.address
    ? `${vm.location.fullLocationText} - ${vm.location.address}`
    : vm.location.fullLocationText

  return (
    <View style={s.rootContainer} testID="service-detail-screen">
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />

      {/* Main Content ScrollView */}
      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
            progressViewOffset={insets.top + TopBarTokens.detailTopBarBodyHeight}
          />
        }
        contentContainerStyle={[
          s.scrollContent,
          {
            paddingTop: insets.top + TopBarTokens.detailTopBarBodyHeight,
            paddingBottom: hasBottomBar
              ? DetailLayoutTokens.stickyBarContentPadding + insets.bottom
              : DetailLayoutTokens.noBarContentPadding,
          },
        ]}
        testID="service-detail-scroll-view"
      >
        {/* 1. Image Gallery */}
        <Animated.View style={heroParallaxStyle}>
          <ImageGallery
            images={galleryImages}
            index={galleryIndex}
            onIndexChange={setGalleryIndex}
            onPressImage={(idx: number) => {
              setGalleryIndex(idx)
              setIsViewerOpen(true)
            }}
            category="services"
            compactEmptyState={true}
          />
        </Animated.View>

        {/* Owner-only Moderation Hidden Banner */}
        {isOwner && moderationInfo.hiddenByModeration ? (
          <ModerationHiddenBanner
            hiddenByModeration={moderationInfo.hiddenByModeration}
            moderationReason={moderationInfo.moderationReason}
            variant="banner"
          />
        ) : null}

        {/* 2. Specialized Price Header */}
        <Animated.View entering={getEnteringAnimation(1)}>
          <ServicePriceHeader
            title={vm.title}
            price={vm.price}
            serviceTypeLabel={vm.serviceTypeLabel}
            providerTypeLabel={vm.providerTypeLabel}
            providerName={vm.providerName}
            isHomeService={vm.isHomeService}
            postedAtLabel={vm.postedAtLabel}
            viewCount={vm.viewCount}
            locationLabel={locationText}
          />
        </Animated.View>

        {/* 3. Inline Contact Actions (visitor only) */}
        {!isOwner && contactAvailability.mode !== 'hidden' ? (
          <Animated.View entering={getEnteringAnimation(2)}>
            <ContactActions
              variant="inline"
              availability={contactAvailability}
              onChat={contact.chat}
              onCall={contact.call}
              onWhatsApp={contact.whatsApp}
              busyAction={contact.busyAction}
            />
          </Animated.View>
        ) : null}

        {/* 4. Seller Card (Section 4 - below contact actions, above specializations) */}
        {!isOwner ? (
          <Animated.View entering={getEnteringAnimation(3)}>
            <SellerCard
              seller={sellerCardData}
              onPressProfile={handleSellerProfilePress}
            />
            <SellerRatingBlock sellerId={vm.seller.id} isOwner={isOwner} />
          </Animated.View>
        ) : null}

        {/* 5. Specializations & Tags */}
        {(vm.specializations.length > 0 || searchQuery.trim().length > 0) && (
          <Animated.View entering={getEnteringAnimation(4)}>
            {searchQuery.trim() && filteredSpecializations.length === 0 ? (
              <View style={s.noMatchContainer} testID="specs-no-match">
                <Text style={s.noMatchText}>لا توجد نتائج مطابقة</Text>
              </View>
            ) : (
              <ServiceSpecializations specializations={filteredSpecializations} />
            )}
          </Animated.View>
        )}

        {/* 6. Schedule & Working Days Card (renders schedule or unspecified, D-232 decision d6) */}
        <Animated.View entering={getEnteringAnimation(5)}>
          <ServiceScheduleCard
            schedule={vm.workingSchedule}
          />
        </Animated.View>

        {/* 7. Description */}
        {Boolean(vm.description) && (
          <Animated.View entering={getEnteringAnimation(6)}>
            <ListingDescription text={vm.description} collapsedLines={5} />
          </Animated.View>
        )}

        {/* 8. Location Map (only when coordinates exist, D-385) */}
        {vm.location.hasCoordinates &&
        vm.location.latitude !== undefined &&
        vm.location.longitude !== undefined ? (
          <Animated.View entering={getEnteringAnimation(7)}>
            <DetailLocationMap
              latitude={vm.location.latitude}
              longitude={vm.location.longitude}
            />
          </Animated.View>
        ) : null}

        {/* 9. Website Card */}
        {Boolean(vm.website) && (
          <Animated.View entering={getEnteringAnimation(8)}>
            <ServiceWebsiteCard website={vm.website} />
          </Animated.View>
        )}

        {/* 9b. Similar Services Listings (D-386) */}
        {similarListings.items.length > 0 || similarListings.isLoading || similarListings.isError ? (
          <Animated.View entering={getEnteringAnimation(9)} testID="service-similar-section">
            <SimilarListingsGrid<SimilarServiceItem>
              items={similarListings.items}
              isLoading={similarListings.isLoading}
              isError={similarListings.isError}
              onRetry={similarListings.refetch}
              page={similarPage}
              pageCount={1}
              onPageChange={setSimilarPage}
              renderItem={(svc) => {
                const card = mapServiceToCard(svc)
                const priceDisplay =
                  card.price !== undefined
                    ? `${card.price.toLocaleString('en-US')} ${card.currency ?? 'ر.ع.'}`
                    : card.priceText
                const rawCount = (svc as { _count?: { images?: number } })._count?.images
                return (
                  <SimilarListingCard
                    key={svc.id}
                    title={card.title}
                    imageUri={card.images[0]}
                    knownImageCount={typeof rawCount === 'number' && rawCount >= 1 ? rawCount : undefined}
                    priceLabel={priceDisplay}
                    metaLabel={card.governorate || undefined}
                    placeholderIcon="build"
                    onPress={() => router.push(`/services/${svc.id}`)}
                  />
                )
              }}
            />
          </Animated.View>
        ) : null}

        {/* 10. Safety Tips */}
        <Animated.View entering={getEnteringAnimation(9)}>
          <SafetyTips
            role={isOwner ? 'seller' : 'buyer'}
            title={
              isOwner
                ? SERVICE_PROVIDER_SAFETY_TIPS_TITLE
                : SERVICE_CUSTOMER_SAFETY_TIPS_TITLE
            }
            tips={
              isOwner
                ? SERVICE_PROVIDER_SAFETY_TIPS
                : SERVICE_CUSTOMER_SAFETY_TIPS
            }
          />
        </Animated.View>

        {/* 10b. Report Listing (visitor only) */}
        <ReportListingRow
          listingId={id}
          targetModel="carService"
          redirectPath={`/services/${id}`}
          isOwner={isOwner}
        />

        {/* 11. Support Button */}
        <Animated.View entering={getEnteringAnimation(10)}>
          <SupportButton onPress={handleSupportPress} />
        </Animated.View>
      </Animated.ScrollView>

      {/* ── Fixed Bottom Actions Bar ────────────────────────────── */}
      {isOwner ? (
        <OwnerManageBar
          variant="sticky"
          viewCount={vm.viewCount}
          busyAction={ownerBusyAction}
          actions={OWNER_ACTIONS}
          onAction={handleOwnerAction}
        />
      ) : contactAvailability.mode !== 'hidden' ? (
        <ContactActions
          variant="sticky"
          availability={contactAvailability}
          busyAction={contact.busyAction}
          onCall={contact.call}
          onWhatsApp={contact.whatsApp}
          onChat={contact.chat}
          scrollY={scrollY}
          threshold={320}
        />
      ) : null}

      {/* Fullscreen Image Viewer Modal */}
      <ImageViewerModal
        visible={isViewerOpen}
        images={galleryImages}
        initialIndex={galleryIndex}
        onClose={() => setIsViewerOpen(false)}
        category="services"
      />

      {/* Floating Glassmorphic Top Bar (Overlay) */}
      <DetailTopBar
        onBack={goBackSafely}
        onShare={handleShare}
        isFavorite={favoriteToggle.isFavorite}
        favoriteBusy={favoriteToggle.isBusy}
        canFavorite={!isOwner}
        onToggleFavorite={favoriteToggle.toggle}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        placeholder="ابحث في تفاصيل الخدمة..."
      />

      {/* Pinned Stale Data Banner directly below overlaid top bar */}
      {isRefetchError ? (
        <DetailStaleBanner
          onRetry={refetch}
          isRefetching={refreshing}
        />
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  scrollContent: {
    gap: Spacing.space2,
  },
  noMatchContainer: {
    marginHorizontal: Spacing.space4,
    marginVertical: Spacing.space3,
    padding: Spacing.space4,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  noMatchText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
})
