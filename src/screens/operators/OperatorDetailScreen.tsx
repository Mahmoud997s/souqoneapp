import React, { useState, useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Linking,
  Share,
  RefreshControl,
  I18nManager,
} from 'react-native'
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg'
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { editRoute, loginRoute } from '../../navigation/listingRoutes'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { TopBarTokens, DetailLayoutTokens } from '../../constants/topBarTokens'
import { PublicProfileTokens } from '../../constants/publicProfileTokens'
import { SUPPORT_MAILTO } from '../../constants/support'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'

// Hooks & Utilities
import { useOperatorDetail } from '../../hooks/listing-detail/useOperatorDetail'
import { useDetailRefresh } from '../../hooks/listing-detail/useDetailRefresh'
import { useOperatorReviews } from '../../hooks/listing-detail/useOperatorReviews'
import { useOperatorOwnerActions } from '../../hooks/listing-detail/useOperatorOwnerActions'
import { useListingContact } from '../../hooks/listing-detail/useListingContact'
import { useFavoriteToggle } from '../../hooks/listing-detail/useFavoriteToggle'
import { useGlassSupport } from '../../components/navigation/glassSupport'
import { translateOperatorOwnerError } from '../../utils/listing-detail/operatorOwnerErrors'
import { assertOwnerHasPhoneForEdit } from '../../utils/assertOwnerHasPhoneForEdit'
import { useAppReducedMotion } from '../../utils/listing-detail/useAppReducedMotion'
import {
  OPERATOR_HIRER_SAFETY_TIPS_TITLE,
  OPERATOR_HIRER_SAFETY_TIPS,
  OPERATOR_OWNER_SAFETY_TIPS_TITLE,
  OPERATOR_OWNER_SAFETY_TIPS,
} from '../../constants/listing-detail/safetyTips'
import { buildShareMessage } from '../../hooks/listing-detail/useShareListing'

// Shared Presentational Components
import { ImageViewerModal } from '../../components/listing-detail/ImageViewerModal'
import {
  ContactActions,
  type ContactAvailability,
} from '../../components/listing-detail/ContactActions'
import {
  OwnerManageBar,
  type OwnerActionId,
} from '../../components/listing-detail/OwnerManageBar'
import { ListingDescription } from '../../components/listing-detail/ListingDescription'
import { SafetyTips } from '../../components/listing-detail/SafetyTips'
import { SupportButton } from '../../components/listing-detail/SupportButton'
import { ModerationHiddenBanner, ReportListingRow } from '../../components/moderation'
import { extractModerationHiddenInfo } from '../../utils/moderationErrors'
import { DetailStates, DetailStateKind } from '../../components/listing-detail/DetailStates'
import type { GalleryImage } from '../../types/carDetailViewModel.types'

// Shared Listing-Detail Components
import {
  LocationCard,
  DetailStaleBanner,
} from '../../components/listing-detail'
import { getDetailErrorKind } from '../../utils/listing-detail/getDetailErrorKind'

// Operator-Specific Presentational Components
import {
  OperatorHeroHeader,
  OperatorRatesCard,
  OperatorCertificationsCard,
  OperatorReviewsCard,
  OperatorPendingDeletionBanner,
  OperatorFloatingTopBar,
} from '../../components/operators/detail'

export interface OperatorDetailScreenProps {
  id: string
}

export function OperatorDetailScreen({ id }: OperatorDetailScreenProps) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const reducedMotion = useAppReducedMotion()

  const { state, vm, raw, error, isRefetchError, refetch } = useOperatorDetail(id)
  const { refreshing, onRefresh } = useDetailRefresh(refetch)
  const isOwner = Boolean(user && vm && user.id === vm.seller.id)
  const moderationInfo = extractModerationHiddenInfo(raw)

  const ownerActions = useOperatorOwnerActions(isOwner ? vm : undefined)

  const contact = useListingContact(
    'OPERATOR_LISTING',
    id,
    `/equipment/operators/${id}`,
    vm?.title
  )

  const glassSupport = useGlassSupport()
  const fav = useFavoriteToggle('OPERATOR_LISTING', id, false, {
    redirectPath: `/equipment/operators/${id}`,
    title: vm?.title,
  })

  const reviewsQuery = useOperatorReviews(id)

  // Scroll tracking for Navbar & Floating Contact
  const scrollY = useSharedValue(0)
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y
    },
  })

  // State
  const [activeCertificateImage, setActiveCertificateImage] = useState<string | null>(null)

  const availability: ContactAvailability = useMemo(() => {
    if (!vm) return { mode: 'hidden' }
    if (vm.whatsappEnabled) return { mode: 'full' }
    return { mode: 'noWhatsapp' }
  }, [vm])

  const handleOwnerAction = async (actionId: OwnerActionId) => {
    if (actionId === 'edit') {
      if (!assertOwnerHasPhoneForEdit()) return
      router.push(editRoute('OPERATOR_LISTING', id))
      return
    }

    const actionDef = ownerActions.actions.find((a) => a.id === actionId)
    if (actionDef?.requiresConfirm) {
      toastService.confirm({
        title: actionDef.confirmTitle ?? 'تأكيد الإجراء',
        message: actionDef.confirmMessage ?? 'هل أنت متأكد من تنفيذ هذا الإجراء؟',
        intent: actionDef.tone === 'danger' ? 'danger' : 'primary',
        confirmLabel: actionDef.confirmLabel ?? 'تأكيد',
        cancelLabel: 'إلغاء',
        onConfirm: async () => {
          try {
            await ownerActions.run(actionId)
            toastService.show({
              kind: 'success',
              title: actionId === 'delete' ? 'تم إرسال طلب الحذف' : 'تم إلغاء طلب الحذف',
            })
          } catch (err) {
            const msg = translateOperatorOwnerError(err)
            toastService.show({ kind: 'error', title: msg })
          }
        },
      })
      return
    }

    try {
      await ownerActions.run(actionId)
    } catch (err) {
      const msg = translateOperatorOwnerError(err)
      toastService.show({ kind: 'error', title: msg })
    }
  }

  const handleCancelPendingDeletion = () => {
    handleOwnerAction('restore')
  }

  const handleOpenReviewsList = () => {
    if (!vm) return
    router.push(`/reviews/${id}?type=OPERATOR_LISTING`)
  }

  const handleOpenWriteReview = () => {
    if (!vm) return
    if (!user) {
      router.push(loginRoute(`/reviews/${id}?type=OPERATOR_LISTING&write=true`))
      return
    }
    router.push(`/reviews/${id}?type=OPERATOR_LISTING&write=true`)
  }

  const handleOpenSupport = () => {
    Linking.openURL(SUPPORT_MAILTO).catch(() => {
      toastService.show({ kind: 'error', title: 'تعذر فتح تطبيق البريد' })
    })
  }

  const handleShare = async () => {
    try {
      const message = buildShareMessage(vm?.title ?? 'مشغل معدات', id)
      await Share.share({ message })
    } catch {
      // non-fatal
    }
  }

  // Loading, Not Found, Offline, Timeout, ServerError, Error states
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

    return <DetailStates kind={kind} onBack={() => router.back()} onRetry={() => refetch()} />
  }

  const certificateImagesList: GalleryImage[] = activeCertificateImage
    ? [
        {
          id: 'cert-doc-view',
          url: activeCertificateImage,
          order: 0,
          isPrimary: true,
        },
      ]
    : []

  return (
    <View style={s.container} testID="operator-detail-screen">
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <Svg
        testID="operator-detail-top-glow"
        width="100%"
        height={PublicProfileTokens.pageTopGlowHeight}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={s.topGlow}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient
            id="operator-detail-top-glow-gradient"
            cx={I18nManager.isRTL ? '94%' : '6%'}
            cy="0%"
            r="85%"
          >
            <Stop offset="0%" stopColor={Colors.primary} stopOpacity={0.12} />
            <Stop offset="100%" stopColor={Colors.surfaceAlt} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#operator-detail-top-glow-gradient)" />
      </Svg>

      <Animated.ScrollView
        testID="operator-detail-scroll-view"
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
            paddingBottom: DetailLayoutTokens.stickyBarContentPadding + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Owner-only Moderation Hidden Banner */}
        {isOwner && moderationInfo.hiddenByModeration ? (
          <ModerationHiddenBanner
            hiddenByModeration={moderationInfo.hiddenByModeration}
            moderationReason={moderationInfo.moderationReason}
            variant="banner"
          />
        ) : null}

        {/* Pending Deletion Banner (Owner only) */}
        {isOwner && vm.pendingDeletion && (
          <OperatorPendingDeletionBanner
            pendingDeletion={vm.pendingDeletion}
            onCancel={handleCancelPendingDeletion}
            busyAction={ownerActions.busyAction === 'restore' ? 'cancelDeletion' : null}
          />
        )}

        {/* Profile Hero Header */}
        <OperatorHeroHeader vm={vm} support={glassSupport} />

        {/* Primary Action Row: Contact Actions for visitors (Owner uses sticky bottom bar) */}
        {!isOwner ? (
          <ContactActions
            variant="inline"
            availability={availability}
            busyAction={contact.busyAction}
            onCall={contact.call}
            onWhatsApp={contact.whatsApp}
            onChat={contact.chat}
          />
        ) : null}

        {/* Profile Bio / Description */}
        {Boolean(vm.description) && (
          <ListingDescription text={vm.description} collapsedLines={5} />
        )}

        {/* ONE Merged Block: Specializations, Equipment & Certifications */}
        <OperatorCertificationsCard
          equipmentTypes={vm.equipmentTypes}
          certifications={vm.certifications}
          specializations={vm.specializations}
          onPressCertificate={(img) => setActiveCertificateImage(img)}
        />

        {/* Rates Breakdown */}
        <OperatorRatesCard rates={vm.rates} />

        {/* Location / Service Area Card */}
        <LocationCard
          locationText={vm.location.fullLocationText}
          latitude={vm.location.latitude}
          longitude={vm.location.longitude}
        />

        {/* Reviews Card */}
        <OperatorReviewsCard
          averageRating={reviewsQuery.summary.averageRating}
          totalReviews={reviewsQuery.summary.reviewCount}
          isLoading={reviewsQuery.isLoading}
          isError={reviewsQuery.isError}
          canWrite={!isOwner}
          onPressViewAll={handleOpenReviewsList}
          onPressWrite={handleOpenWriteReview}
          onRetry={reviewsQuery.refetch}
        />

        {/* Safety Tips */}
        <SafetyTips
          role={isOwner ? 'seller' : 'buyer'}
          title={isOwner ? OPERATOR_OWNER_SAFETY_TIPS_TITLE : OPERATOR_HIRER_SAFETY_TIPS_TITLE}
          tips={isOwner ? OPERATOR_OWNER_SAFETY_TIPS : OPERATOR_HIRER_SAFETY_TIPS}
        />

        {/* Report Listing (visitor only) */}
        <ReportListingRow
          listingId={id}
          targetModel="operatorListing"
          redirectPath={`/equipment/operators/${id}`}
          isOwner={isOwner}
        />

        {/* Support Button */}
        <SupportButton onPress={handleOpenSupport} />
      </Animated.ScrollView>

      {/* Sticky Bottom Floating Bar (Owner Manage Bar OR Visitor Contact Actions) */}
      {isOwner ? (
        <OwnerManageBar
          variant="sticky"
          actions={ownerActions.actions}
          onAction={handleOwnerAction}
          busyAction={ownerActions.busyAction}
          viewCount={ownerActions.viewCount}
        />
      ) : (
        <ContactActions
          variant="sticky"
          availability={availability}
          busyAction={contact.busyAction}
          onCall={contact.call}
          onWhatsApp={contact.whatsApp}
          onChat={contact.chat}
          scrollY={scrollY}
          threshold={320}
        />
      )}

      {/* Certificate Document Image Viewer Modal */}
      <ImageViewerModal
        visible={Boolean(activeCertificateImage)}
        images={certificateImagesList}
        initialIndex={0}
        onClose={() => setActiveCertificateImage(null)}
        category="operators"
      />

      {/* Floating Circular Top Bar (Overlay) */}
      <OperatorFloatingTopBar
        topInset={insets.top}
        onBack={() => router.back()}
        onShare={handleShare}
        isOwner={isOwner}
        isFavorite={fav.isFavorite}
        favoriteBusy={fav.isBusy}
        onToggleFavorite={fav.toggle}
        support={glassSupport}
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
  container: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
  },
  topGlow: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  scrollContent: {
    paddingBottom: Spacing.space6,
  },
})
