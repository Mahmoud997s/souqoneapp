import React, { useState, useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Linking,
  TouchableOpacity,
  RefreshControl,
} from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  FadeInDown,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { editRoute } from '../../navigation/listingRoutes'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { matchesArabicQuery } from '../../utils/arabicNormalize'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { Shadows } from '../../constants/shadows'
import { TopBarTokens, DetailLayoutTokens } from '../../constants/topBarTokens'
import { RTLText } from '../../constants/rtl'
import { lineHeightFor } from '../../constants/typography'
import { SUPPORT_MAILTO } from '../../constants/support'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import { resolveOwnerActionSuccessToastTitle } from '../../utils/listing-detail/ownerActionToast'

// Hooks & Utilities
import { useEquipmentDetail } from '../../hooks/listing-detail/useEquipmentDetail'
import { useDetailRefresh } from '../../hooks/listing-detail/useDetailRefresh'
import { useFavoriteToggle } from '../../hooks/listing-detail/useFavoriteToggle'
import { useListingContact } from '../../hooks/listing-detail/useListingContact'
import { useShareListing } from '../../hooks/listing-detail/useShareListing'
import {
  useEquipmentOwnerActions,
  isOptimisticLockError,
} from '../../hooks/listing-detail/useEquipmentOwnerActions'
import {
  useVerticalSimilarListings,
  type SimilarEquipmentItem,
} from '../../hooks/listing-detail/useSimilarListings'
import { translateEquipmentOwnerError } from '../../utils/listing-detail/equipmentOwnerErrors'
import { assertOwnerHasPhoneForEdit } from '../../utils/assertOwnerHasPhoneForEdit'
import { formatSimilarListingPrice } from '../../utils/listing-detail/formatSimilarListingPrice'
import { useAppReducedMotion } from '../../utils/listing-detail/useAppReducedMotion'
import {
  EQUIPMENT_BUYER_SAFETY_TIPS_TITLE,
  EQUIPMENT_BUYER_SAFETY_TIPS,
  EQUIPMENT_RENTER_SAFETY_TIPS_TITLE,
  EQUIPMENT_RENTER_SAFETY_TIPS,
  EQUIPMENT_SELLER_SAFETY_TIPS_TITLE,
  EQUIPMENT_SELLER_SAFETY_TIPS,
} from '../../constants/listing-detail/safetyTips'

// Presentational Components
import { ImageGallery } from '../../components/listing-detail/ImageGallery'
import { ImageViewerModal } from '../../components/listing-detail/ImageViewerModal'
import { SellerCard } from '../../components/listing-detail/SellerCard'
import { SellerRatingBlock } from '../../components/listing-detail/SellerRatingBlock'
import {
  ContactActions,
  type ContactAvailability,
} from '../../components/listing-detail/ContactActions'
import {
  OwnerManageBar,
  type OwnerActionId,
} from '../../components/listing-detail/OwnerManageBar'
import { ListingDescription } from '../../components/listing-detail/ListingDescription'
import { SpecsSections } from '../../components/listing-detail/SpecsSections'
import { SimilarListingsGrid } from '../../components/listing-detail/SimilarListingsGrid'
import { SafetyTips } from '../../components/listing-detail/SafetyTips'
import { SupportButton } from '../../components/listing-detail/SupportButton'
import { ModerationHiddenBanner, ReportListingRow } from '../../components/moderation'
import { extractModerationHiddenInfo } from '../../utils/moderationErrors'
import { DetailStates, DetailStateKind } from '../../components/listing-detail/DetailStates'

import {
  DetailTopBar,
  DetailLocationMap,
  DetailStaleBanner,
} from '../../components/listing-detail'
import { getDetailErrorKind } from '../../utils/listing-detail/getDetailErrorKind'

// Equipment-Specific Presentational Components
import {
  EquipmentHeaderBlock,
  EquipmentRentalCard,
  EquipmentWantedCard,
} from '../../components/equipment/detail'

import type { EquipmentDetailViewModel } from '../../types/equipmentDetailViewModel.types'

const DUMMY_VM: EquipmentDetailViewModel = {
  id: '', version: 1, status: 'ACTIVE', title: '', description: '', listingType: 'SALE',
  equipmentListingType: 'EQUIPMENT_SALE', equipmentType: 'EXCAVATOR', equipmentTypeLabel: '',
  price: { amount: 0, formattedAmount: '0', currency: 'ر.ع', fullPriceLabel: '0 ر.ع', isNegotiable: false, listingType: 'SALE' },
  images: [], location: { fullLocationText: '', hasCoordinates: false },
  seller: { id: '', name: '', username: '', isVerified: false, memberSinceLabel: '' },
  whatsappEnabled: true, postedAtLabel: '', viewCount: 0, keySpecs: [], specsSections: [],
  features: [], operatorBadge: null, rental: null, wanted: null,
}

export interface EquipmentDetailScreenProps {
  id: string
}

/**
 * EquipmentDetailScreen
 * Real-data container screen for equipment listings (sale, rent, wanted).
 * Replaces old legacy equipment detail route with modern listing-detail architecture.
 */
export function EquipmentDetailScreen({ id }: EquipmentDetailScreenProps) {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { user } = useAuthStore()

  // 1. Data Query
  const { state, vm, raw, refetch, isRefetchError, error } = useEquipmentDetail(id)
  const { refreshing, onRefresh } = useDetailRefresh(refetch)

  // 2. Ownership
  const isOwner = Boolean(user && vm && user.id === vm.seller.id)
  const moderationInfo = extractModerationHiddenInfo(raw)

  // 3. Foundation Hooks
  const currentVm = vm ?? DUMMY_VM
  const favoriteToggle = useFavoriteToggle('EQUIPMENT_LISTING', id, false, {
    redirectPath: `/equipment/${id}`,
  })
  const shareListing = useShareListing(currentVm, { shareTitle: vm?.title ?? 'إعلان معدة' })
  const contact = useListingContact('EQUIPMENT_LISTING', id, `/equipment/${id}`, vm?.title)
  const ownerActions = useEquipmentOwnerActions(currentVm)
  const similarListings = useVerticalSimilarListings('equipment', id)

  // 4. UI Local State
  const [galleryIndex, setGalleryIndex] = useState<number>(0)
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [similarPage, setSimilarPage] = useState<number>(1)

  // 5. Scroll Tracker for glassmorphic navbar and sticky bars
  const scrollY = useSharedValue(0)
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y
    },
  })

  // 6. Reduced Motion & Animations
  const shouldReduceMotion = useAppReducedMotion()

  const heroParallaxStyle = useAnimatedStyle(() => {
    if (shouldReduceMotion) return {}
    const translateY = interpolate(scrollY.value, [-150, 0, 250], [-40, 0, 60], Extrapolation.CLAMP)
    const scale = interpolate(scrollY.value, [-150, 0], [1.1, 1], Extrapolation.CLAMP)
    return { transform: [{ translateY }, { scale }] }
  })

  const getEnteringAnimation = (index: number) =>
    shouldReduceMotion ? undefined : FadeInDown.delay(index * 50).springify()

  const goBackSafely = () => (router.canGoBack() ? router.back() : router.push('/'))
  const handleSearchSubmit = (text: string) => router.push({ pathname: '/equipment/browse', params: { search: text } })
  const handleProfilePress = (sellerId: string) => sellerId && router.push(`/profile/${sellerId}`)
  const handleSupportPress = () =>
    Linking.openURL(SUPPORT_MAILTO).catch(() => {
      toastService.show({ kind: 'error', title: 'تعذر فتح تطبيق البريد' })
    })

  const handleOwnerAction = async (actionId: OwnerActionId) => {
    if (actionId === 'edit') {
      if (!assertOwnerHasPhoneForEdit()) return
      router.push(editRoute('EQUIPMENT_LISTING', id))
      return
    }

    const action = ownerActions.actions.find((a) => a.id === actionId)
    if (!action) return

    const execute = async () => {
      try {
        await ownerActions.run(actionId)
        if (actionId === 'delete') {
          toastService.show({ kind: 'success', title: 'تم حذف الإعلان' })
          goBackSafely()
          return
        }
        await refetch()
        toastService.show({
          kind: 'success',
          title: resolveOwnerActionSuccessToastTitle(actionId),
        })
      } catch (err: unknown) {
        if (isOptimisticLockError(err)) {
          toastService.show({ kind: 'error', title: translateEquipmentOwnerError(err) })
        } else {
          toastService.show({ kind: 'error', title: translateEquipmentOwnerError(err) })
        }
      }
    }

    if (action.requiresConfirm) {
      toastService.confirm({
        title: action.confirmTitle ?? 'تأكيد الإجراء',
        message: action.confirmMessage ?? 'هل أنت متأكد من تنفيذ هذا الإجراء؟',
        intent: action.tone === 'danger' ? 'danger' : 'primary',
        confirmLabel: action.confirmLabel ?? 'تأكيد',
        cancelLabel: 'إلغاء',
        onConfirm: execute,
      })
    } else {
      await execute()
    }
  }

  // Contact availability mode
  const getContactAvailability = (): ContactAvailability => {
    if (!vm || isOwner || vm.status === 'SOLD' || vm.status === 'ARCHIVED' || vm.status === 'SUSPENDED') {
      return { mode: 'hidden' }
    }
    if (!vm.whatsappEnabled) {
      return { mode: 'noWhatsapp' }
    }
    return { mode: 'full' }
  }

  const contactAvailability = getContactAvailability()

  // Filter specs sections by search query
  const filteredSpecsSections = useMemo(() => {
    if (!vm) return []
    if (!searchQuery.trim()) return vm.specsSections
    return vm.specsSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) =>
          matchesArabicQuery(item.label, searchQuery, item.value)
        ),
      }))
      .filter((section) => section.items.length > 0)
  }, [vm, searchQuery])

  // Non-ready states render DetailStates directly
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
        <StatusBar barStyle="dark-content" backgroundColor={Colors.white} translucent />
        <DetailStates
          kind={kind}
          onRetry={refetch}
          onBack={goBackSafely}
        />
      </View>
    )
  }

  const isWanted = vm.equipmentListingType === 'EQUIPMENT_WANTED'
  const isRental = vm.equipmentListingType === 'EQUIPMENT_RENT'

  const kindLabel = isWanted
    ? 'مطلوب معدة'
    : isRental
    ? 'للإيجار'
    : 'للبيع'

  // Safety tips resolution (WANTED visitor is supplier/seller; owner is requester/buyer)
  const tipsTitle = isWanted
    ? isOwner
      ? EQUIPMENT_BUYER_SAFETY_TIPS_TITLE
      : EQUIPMENT_SELLER_SAFETY_TIPS_TITLE
    : isOwner
    ? EQUIPMENT_SELLER_SAFETY_TIPS_TITLE
    : isRental
    ? EQUIPMENT_RENTER_SAFETY_TIPS_TITLE
    : EQUIPMENT_BUYER_SAFETY_TIPS_TITLE

  const tipsList = isWanted
    ? isOwner
      ? EQUIPMENT_BUYER_SAFETY_TIPS
      : EQUIPMENT_SELLER_SAFETY_TIPS
    : isOwner
    ? EQUIPMENT_SELLER_SAFETY_TIPS
    : isRental
    ? EQUIPMENT_RENTER_SAFETY_TIPS
    : EQUIPMENT_BUYER_SAFETY_TIPS

  const statusBadge =
    vm.status === 'SOLD' ? { label: 'تم البيع', tone: 'danger' as const }
    : vm.status === 'RENTED' ? { label: 'تم التأجير', tone: 'warning' as const }
    : vm.status === 'ARCHIVED' ? { label: 'مؤرشف', tone: 'neutral' as const }
    : vm.status === 'DRAFT' ? { label: 'مسودة', tone: 'neutral' as const }
    : undefined

  const hasBottomBar = isOwner || contactAvailability.mode !== 'hidden'

  return (
    <View style={s.rootContainer} testID="equipment-detail-screen">
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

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
        testID="equipment-detail-scroll-view"
      >
        {/* 1. Image Gallery */}
        <Animated.View style={heroParallaxStyle}>
          <ImageGallery
            images={vm.images}
            index={galleryIndex}
            onIndexChange={setGalleryIndex}
            onPressImage={(idx) => {
              setGalleryIndex(idx)
              setIsViewerOpen(true)
            }}
            category="equipment"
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

        {/* 2. Header Block (title, price/no-price, operator badge under price for RENT) */}
        <Animated.View entering={getEnteringAnimation(1)}>
          <EquipmentHeaderBlock
            title={vm.title}
            kindLabel={kindLabel}
            conditionLabel={vm.conditionLabel}
            price={vm.price}
            isWanted={isWanted}
            isRental={isRental}
            operatorBadge={vm.operatorBadge}
            locationText={vm.location.fullLocationText}
            postedAtLabel={vm.postedAtLabel}
            viewCount={vm.viewCount}
            statusBadge={statusBadge}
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

        {/* 4. Seller Card (when not owner) */}
        {!isOwner ? (
          <Animated.View entering={getEnteringAnimation(3)}>
            <SellerCard
              seller={vm.seller}
              onPressProfile={() => handleProfilePress(vm.seller.id)}
            />
            <SellerRatingBlock sellerId={vm.seller.id} isOwner={isOwner} />
          </Animated.View>
        ) : null}

        {/* 5. Description */}
        {vm.description ? (
          <Animated.View entering={getEnteringAnimation(4)}>
            <ListingDescription text={vm.description} collapsedLines={5} />
          </Animated.View>
        ) : null}

        {/* 6. Key Specs (Hours Used first) */}
        {vm.keySpecs.length > 0 ? (
          <Animated.View entering={getEnteringAnimation(5)}>
            <SpecsSections
              sections={[{ title: 'أبرز المواصفات', items: vm.keySpecs }]}
            />
          </Animated.View>
        ) : null}

        {/* 7. Rental Terms Card (RENT only) */}
        {isRental && vm.rental ? (
          <Animated.View entering={getEnteringAnimation(6)}>
            <EquipmentRentalCard rental={vm.rental} />
          </Animated.View>
        ) : null}

        {/* 8. Wanted Request Details Card (WANTED only) */}
        {isWanted && vm.wanted ? (
          <Animated.View entering={getEnteringAnimation(7)}>
            <EquipmentWantedCard wanted={vm.wanted} />
          </Animated.View>
        ) : null}

        {/* 9. Structured Specifications Sections (includes features section) */}
        {filteredSpecsSections.length > 0 ? (
          <Animated.View entering={getEnteringAnimation(8)}>
            <SpecsSections sections={filteredSpecsSections} />
          </Animated.View>
        ) : null}

        {/* 10. Location Map (only when coordinates exist, D-385) */}
        {vm.location.hasCoordinates &&
        vm.location.latitude !== undefined &&
        vm.location.longitude !== undefined ? (
          <Animated.View entering={getEnteringAnimation(9)}>
            <DetailLocationMap
              latitude={vm.location.latitude}
              longitude={vm.location.longitude}
            />
          </Animated.View>
        ) : null}

        {/* 11. Similar Listings Grid (shows loading, error, items; hides when empty) */}
        {similarListings.items.length > 0 || similarListings.isLoading || similarListings.isError ? (
          <Animated.View entering={getEnteringAnimation(10)} testID="equipment-similar-section">
            <SimilarListingsGrid<SimilarEquipmentItem>
              items={similarListings.items}
              isLoading={similarListings.isLoading}
              isError={similarListings.isError}
              onRetry={similarListings.refetch}
              page={similarPage}
              pageCount={1}
              onPageChange={setSimilarPage}
              renderItem={(eq) => {
                const rawImg = eq.images?.[0]
                const imgUri = typeof rawImg === 'string' ? rawImg : rawImg?.url
                const priceDisplay = formatSimilarListingPrice(eq)

                return (
                  <TouchableOpacity
                    key={eq.id}
                    style={s.similarCard}
                    onPress={() => router.push(`/equipment/${eq.id}`)}
                    activeOpacity={0.8}
                    testID="similar-item-card"
                  >
                    <View style={s.similarCardImagePlaceholder}>
                      {imgUri ? (
                        <Image
                          source={{ uri: imgUri }}
                          style={StyleSheet.absoluteFill}
                          contentFit="cover"
                        />
                      ) : (
                        <Ionicons
                          name="hardware-chip-outline"
                          size={28}
                          color={Colors.primary}
                        />
                      )}
                    </View>
                    <Text style={s.similarCardTitle} numberOfLines={2}>
                      {eq.title}
                    </Text>
                    {priceDisplay ? (
                      <Text style={s.similarCardPrice} numberOfLines={1}>
                        {priceDisplay}
                      </Text>
                    ) : null}
                    {eq.city ? (
                      <Text style={s.similarCardMeta} numberOfLines={1}>
                        {eq.city}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                )
              }}
            />
          </Animated.View>
        ) : null}

        {/* 12. Safety Tips */}
        <Animated.View entering={getEnteringAnimation(11)}>
          <SafetyTips
            role={
              isWanted
                ? isOwner
                  ? 'buyer'
                  : 'seller'
                : isOwner
                ? 'seller'
                : 'buyer'
            }
            title={tipsTitle}
            tips={tipsList}
          />
        </Animated.View>

        {/* 12b. Report Listing (visitor only) */}
        <ReportListingRow
          listingId={id}
          targetModel="equipmentListing"
          redirectPath={`/equipment/${id}`}
          isOwner={isOwner}
        />

        {/* 13. Support Button */}
        <Animated.View entering={getEnteringAnimation(12)}>
          <SupportButton onPress={handleSupportPress} />
        </Animated.View>
      </Animated.ScrollView>

      {/* ── Fixed Bottom Actions Bar ────────────────────────────── */}
      {isOwner ? (
        <OwnerManageBar
          variant="sticky"
          viewCount={ownerActions.viewCount}
          busyAction={ownerActions.busyAction}
          actions={ownerActions.actions}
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
        images={vm.images}
        initialIndex={galleryIndex}
        onClose={() => setIsViewerOpen(false)}
        category="equipment"
      />

      {/* Floating Glassmorphic Top Bar (Overlay) */}
      <DetailTopBar
        onBack={goBackSafely}
        onShare={shareListing.share}
        isFavorite={favoriteToggle.isFavorite}
        favoriteBusy={favoriteToggle.isBusy}
        canFavorite={!isOwner}
        onToggleFavorite={favoriteToggle.toggle}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        placeholder="ابحث في تفاصيل المعدة..."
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
  similarCard: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.space3,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  similarCardImagePlaceholder: {
    height: 88,
    backgroundColor: Colors.inputBg,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.space2,
    overflow: 'hidden',
  },
  similarCardTitle: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.text,
    textAlign: 'left',
    marginBottom: Spacing.space1,
  },
  similarCardPrice: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.primary,
    textAlign: 'left',
  },
  similarCardMeta: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    color: Colors.textMuted,
    textAlign: 'left',
    marginTop: 2,
  },
})
