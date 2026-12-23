import React, { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GlassNavBar } from '../../src/components/ui/GlassNavBar'
import { EmptyState } from '../../src/components/ui/EmptyState'
import { SkeletonCard } from '../../src/components/ui/SkeletonCard'
import { StaleDataBanner } from '../../src/components/listing-detail/StaleDataBanner'
import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { RTLText } from '../../src/constants/rtl'
import { Shadows } from '../../src/constants/shadows'
import { Spacing } from '../../src/constants/spacing'
import { lineHeightFor } from '../../src/constants/typography'
import { useBlockedUsersInfinite, useUnblockUserMutation } from '../../src/hooks/useModeration'
import { toastService } from '../../src/store/toastStore'
import type { BlockedUserItem } from '../../src/types/moderation.types'
import { getListErrorProps } from '../../src/utils/getListErrorProps'
import { getBlockErrorMessage } from '../../src/utils/moderationErrors'
import { itemsOfPages } from '../../src/utils/pagedItems'

export default function BlockedUsersScreen() {
  const insets = useSafeAreaInsets()
  const [unblockingId, setUnblockingId] = useState<string | null>(null)

  const {
    data,
    isLoading,
    isError,
    error,
    isRefetching,
    isRefetchError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useBlockedUsersInfinite(true)

  const unblockMutation = useUnblockUserMutation()

  const items = useMemo(() => itemsOfPages(data?.pages, (page) => page.items), [data?.pages])

  const topOffset = insets.top + 56

  const handleConfirmUnblock = (userItem: BlockedUserItem) => {
    if (unblockingId !== null) return
    toastService.confirm({
      title: 'إلغاء حظر هذا المستخدم؟',
      message: `هل تريد إلغاء حظر «${userItem.displayName}»؟ سيتمكن من مراسلتك وتقييمك وستعود إعلاناته للظهور في القوائم.`,
      intent: 'primary',
      confirmLabel: 'إلغاء الحظر',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        setUnblockingId(userItem.id)
        try {
          await unblockMutation.mutateAsync(userItem.id)
          toastService.show({ kind: 'success', title: 'تم إلغاء الحظر بنجاح' })
        } catch (err: unknown) {
          toastService.show({ kind: 'error', title: getBlockErrorMessage(err, 'unblock') })
        } finally {
          setUnblockingId(null)
        }
      },
    })
  }

  const renderItem = ({ item }: { item: BlockedUserItem }) => {
    const isBusy = unblockingId === item.id
    const initial = item.displayName.trim().charAt(0) || '؟'
    return (
      <View style={s.rowCard} testID={`blocked-user-row-${item.id}`}>
        <View style={s.userInfo}>
          {item.avatarUrl ? (
            <Image
              source={{ uri: item.avatarUrl }}
              style={s.avatarImage}
              contentFit="cover"
              testID={`blocked-user-avatar-${item.id}`}
            />
          ) : (
            <View style={s.avatarFallback} testID={`blocked-user-initial-${item.id}`}>
              <Text style={s.avatarInitial}>{initial}</Text>
            </View>
          )}
          <Text style={s.displayName} numberOfLines={1}>
            {item.displayName}
          </Text>
        </View>

        <TouchableOpacity
          style={[s.unblockBtn, isBusy ? s.unblockBtnDisabled : null]}
          onPress={() => handleConfirmUnblock(item)}
          disabled={unblockingId !== null}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`إلغاء حظر ${item.displayName}`}
          testID={`unblock-user-btn-${item.id}`}
        >
          {isBusy ? (
            <ActivityIndicator size="small" color={Colors.primaryStrong} />
          ) : (
            <Text style={s.unblockBtnText}>إلغاء الحظر</Text>
          )}
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={s.root} testID="blocked-users-screen">
      <StatusBar barStyle="dark-content" />

      <GlassNavBar
        title="المستخدمون المحظورون"
        paddingTop={insets.top}
        onBackPress={() => router.back()}
        testID="blocked-users-nav-bar"
      />

      {isLoading ? (
        <View style={[s.loadingWrap, { paddingTop: topOffset + Spacing.space3 }]} testID="blocked-users-loading">
          {[1, 2, 3].map((idx) => (
            <SkeletonCard key={idx} fullWidth imageHeight={56} compactBody />
          ))}
        </View>
      ) : isError && items.length === 0 ? (
        <View style={[s.centerWrap, { paddingTop: topOffset }]} testID="blocked-users-error">
          <EmptyState
            {...getListErrorProps(error, 'تعذّر تحميل قائمة المستخدمين المحظورين')}
            actionLabel="إعادة المحاولة"
            onAction={() => {
              void refetch()
            }}
          />
        </View>
      ) : (
        <FlatList
          showsVerticalScrollIndicator={false}
          testID="blocked-users-list"
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[
            s.listContent,
            {
              paddingTop: topOffset + Spacing.space2,
              paddingBottom: Math.max(insets.bottom, Spacing.space4) + Spacing.space4,
            },
            items.length === 0 ? s.listContentEmpty : null,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching && !isFetchingNextPage}
              onRefresh={() => {
                void refetch()
              }}
              tintColor={Colors.primary}
              colors={[Colors.primary]}
              progressViewOffset={topOffset}
            />
          }
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              void fetchNextPage()
            }
          }}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={
            (isError || isRefetchError) && items.length > 0 ? (
              <View style={s.staleWrap} testID="blocked-users-stale-banner">
                <StaleDataBanner
                  onRetry={() => {
                    void refetch()
                  }}
                  isRefetching={isRefetching}
                />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={s.centerWrap} testID="blocked-users-empty">
              <EmptyState
                icon="ban-outline"
                iconType="ionicons"
                title="لا يوجد مستخدمون محظورون"
                subtitle="عند حظر أي مستخدم سيظهر هنا ويمكنك إلغاء الحظر في أي وقت."
              />
            </View>
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={s.footerLoader} testID="blocked-users-footer-loader">
                <ActivityIndicator size="small" color={Colors.primary} />
              </View>
            ) : undefined
          }
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.homeBg,
  },
  loadingWrap: {
    flex: 1,
    paddingHorizontal: Spacing.space4,
    gap: Spacing.space3,
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.space4,
  },
  listContent: {
    paddingHorizontal: Spacing.space4,
    gap: Spacing.space3,
  },
  listContentEmpty: {
    flexGrow: 1,
  },
  staleWrap: {
    marginBottom: Spacing.space2,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.space3,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space3,
    ...Shadows.card,
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
  },
  avatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.inputBg,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.paleMint,
    borderWidth: 1,
    borderColor: Colors.primaryBorderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: lineHeightFor(16),
    color: Colors.primaryStrong,
    textAlign: 'center',
  },
  displayName: {
    ...RTLText,
    flex: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.text,
    textAlign: 'left',
  },
  unblockBtn: {
    minHeight: Spacing.touch,
    minWidth: 96,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.paleMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unblockBtnDisabled: {
    opacity: 0.6,
  },
  unblockBtnText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.primaryStrong,
    textAlign: 'center',
  },
  footerLoader: {
    paddingVertical: Spacing.space4,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
