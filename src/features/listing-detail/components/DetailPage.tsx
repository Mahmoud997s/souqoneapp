import React, { useCallback, useMemo } from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DetailStaleBanner } from '../../../components/listing-detail/DetailStaleBanner'
import { ImageViewerModal } from '../../../components/listing-detail/ImageViewerModal'
import { Colors } from '../../../constants/colors'
import { useDetailRefresh } from '../../../hooks/listing-detail/useDetailRefresh'
import { toExpoHref } from '../../../navigation/authRedirect'
import { useAuthStore } from '../../../store/authStore'
import { openSupportMail } from '../../../utils/openSupportMail'
import { useDetailActions, usePhotoViewer, type OwnerControls } from '../hooks/useDetailActions'
import type { DetailPageModel } from '../model/detailPage.types'
import { ClosedBar } from './bars/ClosedBar'
import { ContactBar } from './bars/ContactBar'
import { OwnerBar } from './bars/OwnerBar'
import { DetailBlockView } from './DetailBlockView'
import { DetailHeader } from './hero/DetailHeader'
import { DetailHero } from './hero/DetailHero'
import { ProfileCover } from './hero/ProfileCover'
import { DETAIL } from './parts/detailTokens'

export interface DetailPageProps {
  page: DetailPageModel
  owner: OwnerControls
  refetch: () => Promise<unknown>
  /** The last read failed and the page shows what was read before. */
  isRefetchError: boolean
}

/** The page of one ad, of any section: it draws what buildDetailPage decided. */
export function DetailPage({ page, owner, refetch, isRefetchError }: DetailPageProps) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const isGuest = useAuthStore((s) => !s.user)
  const { favorite, share, contact, goBack, runOwnerAction, barActions, manageStatus, cancelDeletion } = useDetailActions({
    page,
    owner,
    refetch,
  })
  const { refreshing, onRefresh } = useDetailRefresh(refetch)
  const viewer = usePhotoViewer()
  const scrollY = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y
  })
  const { phone, busyAction, reveal, call } = contact
  const isReading = busyAction === 'reveal'
  const phoneReveal = useMemo(
    () => ({ number: phone, isReading, isGuest, onReveal: reveal, onCall: call }),
    [phone, isReading, isGuest, reveal, call],
  )
  const browse = useCallback(() => router.push(toExpoHref(page.browseRoute)), [router, page.browseRoute])

  return (
    <View style={s.page}>
      <Animated.ScrollView
        testID="detail-scroll"
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
            progressViewOffset={insets.top}
          />
        }
      >
        {page.cover === 'profile' ? (
          <ProfileCover />
        ) : (
          <DetailHero
            images={page.images}
            category={page.category}
            requestLabel={page.requestLabel}
            closedLabel={page.closedLabel}
            onOpen={viewer.open}
          />
        )}
        <View style={s.cards}>
          {page.blocks.map((block) => (
            <DetailBlockView
              key={block.kind}
              block={block}
              id={page.id}
              route={page.route}
              phone={block.kind === 'seller' && block.canReveal ? phoneReveal : null}
              onManageStatus={block.kind === 'ownerStrip' ? manageStatus : null}
              onCancelDeletion={block.kind === 'pendingDeletion' ? cancelDeletion : null}
            />
          ))}
        </View>
      </Animated.ScrollView>

      {page.bar === 'contact' ? (
        <ContactBar
          isGuest={isGuest}
          hasWhatsapp={page.whatsappEnabled}
          busyAction={busyAction}
          onChat={contact.chat}
          onWhatsApp={contact.whatsApp}
          onCall={call}
        />
      ) : page.bar === 'owner' ? (
        <OwnerBar
          actions={barActions}
          busyAction={owner.busyAction}
          onAction={runOwnerAction}
          onManageStatus={manageStatus}
          onSupport={page.isHidden ? openSupportMail : null}
        />
      ) : (
        <ClosedBar onBrowse={browse} />
      )}

      <DetailHeader
        title={page.title}
        subtitle={page.priceLabel}
        scrollY={scrollY}
        heroHeight={page.cover === 'profile' ? DETAIL.coverHeight : DETAIL.heroHeight}
        onBack={goBack}
        onShare={share}
        favorite={page.isOwner ? null : favorite}
      />
      {isRefetchError ? <DetailStaleBanner onRetry={refetch} isRefetching={refreshing} /> : null}
      <ImageViewerModal
        visible={viewer.openAt !== null}
        images={page.images}
        initialIndex={viewer.openAt ?? 0}
        onClose={viewer.close}
        category={page.category}
      />
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: Colors.page },
  cards: { gap: DETAIL.cardGap, paddingVertical: DETAIL.cardGap },
})
