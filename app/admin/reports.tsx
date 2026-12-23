import React, { useState } from 'react'
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  FloatingGlassTopBar,
  getFloatingTopBarContentPaddingTop,
} from '../../src/components/navigation/FloatingGlassTopBar'
import { EmptyState } from '../../src/components/ui/EmptyState'
import { SkeletonCard } from '../../src/components/ui/SkeletonCard'
import { AdminGuardView } from '../../src/components/admin'
import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { RTLText } from '../../src/constants/rtl'
import { Spacing } from '../../src/constants/spacing'
import { lineHeightFor } from '../../src/constants/typography'
import { useAdminReportsList } from '../../src/hooks/useAdminModeration'
import { useAuthStore } from '../../src/store/authStore'
import type {
  AdminReportListItem,
  AdminReportStatus,
} from '../../src/types/adminModeration.types'
import type { ReportTargetType } from '../../src/types/moderation.types'
import {
  formatAdminTimestamp,
  getAdminModerationErrorMessage,
  getReportReasonLabelAr,
  getReportStatusLabelAr,
  getTargetTypeLabelAr,
} from '../../src/utils/adminModerationErrors'
import { isAdmin, isStaff } from '../../src/utils/adminRole'

const STATUS_OPTIONS: readonly AdminReportStatus[] = ['OPEN', 'ACTIONED', 'DISMISSED']

const TARGET_TYPE_OPTIONS: readonly { value: ReportTargetType | undefined; label: string }[] = [
  { value: undefined, label: 'الكل' },
  { value: 'LISTING', label: 'إعلانات' },
  { value: 'USER', label: 'مستخدمون' },
  { value: 'MESSAGE', label: 'رسائل' },
  { value: 'REVIEW', label: 'تقييمات' },
]

export default function AdminReportsScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const allowed = isStaff(user?.role)
  const admin = isAdmin(user?.role)

  const [status, setStatus] = useState<AdminReportStatus>('OPEN')
  const [targetType, setTargetType] = useState<ReportTargetType | undefined>(undefined)
  const [page, setPage] = useState(1)

  const { data, isLoading, isError, error, isRefetching, refetch } = useAdminReportsList({
    status,
    targetType,
    page,
    limit: 20,
    enabled: allowed,
  })

  if (!allowed) {
    return <AdminGuardView title="إدارة البلاغات" />
  }

  const items = data?.items ?? []
  const meta = data?.meta
  const totalPages = meta?.totalPages ?? 1

  const handleSelectStatus = (next: AdminReportStatus) => {
    setStatus(next)
    setPage(1)
  }

  const handleSelectTargetType = (next: ReportTargetType | undefined) => {
    setTargetType(next)
    setPage(1)
  }

  const renderItem = ({ item }: { item: AdminReportListItem }) => {
    const previewTitle =
      item.targetPreview.title?.trim() ||
      `${getTargetTypeLabelAr(item.targetType)} #${item.targetId.slice(0, 8)}`
    const isHidden = Boolean(item.targetPreview.hiddenByModeration || item.targetPreview.isDeleted)

    return (
      <TouchableOpacity
        style={s.card}
        activeOpacity={0.75}
        onPress={() =>
          router.push({
            pathname: '/admin/reports/[id]',
            params: { id: item.representativeReportId },
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`عرض تفاصيل البلاغ: ${previewTitle}`}
        testID={`admin-report-row-${item.representativeReportId}`}
      >
        <View style={s.cardTop}>
          {item.targetPreview.firstImage ? (
            <Image
              source={{ uri: item.targetPreview.firstImage }}
              style={s.thumb}
              contentFit="cover"
            />
          ) : (
            <View style={s.thumbPlaceholder}>
              <Ionicons name="document-text-outline" size={22} color={Colors.slateMuted} />
            </View>
          )}

          <View style={s.cardBody}>
            <View style={s.badgesRow}>
              <View style={s.typeBadge}>
                <Text style={s.typeBadgeText}>{getTargetTypeLabelAr(item.targetType)}</Text>
              </View>
              <View style={s.countBadge} testID={`admin-report-count-${item.representativeReportId}`}>
                <Text style={s.countBadgeText}>
                  {item.reporterCount} {item.reporterCount === 1 ? 'بلاغ' : 'بلاغات'}
                </Text>
              </View>
              {isHidden ? (
                <View style={s.hiddenBadge} testID={`admin-report-hidden-${item.representativeReportId}`}>
                  <Text style={s.hiddenBadgeText}>مخفي</Text>
                </View>
              ) : null}
              {item.source === 'AUTO_FILTER' ? (
                <View style={s.autoBadge}>
                  <Text style={s.autoBadgeText}>تصفية تلقائية</Text>
                </View>
              ) : null}
            </View>

            <Text style={s.cardTitle} numberOfLines={2}>
              {previewTitle}
            </Text>

            <View style={s.metaRow}>
              <Text style={s.reasonText} numberOfLines={1}>
                {getReportReasonLabelAr(item.topReason)}
              </Text>
              <Text style={s.timeText}>{formatAdminTimestamp(item.lastReportedAt)}</Text>
            </View>
          </View>

          <Ionicons name="chevron-back" size={16} color={Colors.slateMuted} />
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <View style={s.root} testID="admin-reports-screen">
      <FloatingGlassTopBar
        title="إدارة البلاغات"
        topInset={insets.top}
        onBack={() => router.back()}
        testID="admin-reports-top-bar"
        surfaceTestID="admin-reports-top-bar-surface"
        backTestID="admin-reports-back"
        spacerTestID="admin-reports-top-bar-spacer"
        trailingAction={
          admin
            ? {
                icon: 'ban-outline',
                onPress: () => router.push('/admin/banned-terms' as never),
                accessibilityLabel: 'الكلمات المحظورة',
                testID: 'admin-reports-banned-terms-btn',
              }
            : undefined
        }
      />

      <View style={[s.filtersWrap, { paddingTop: getFloatingTopBarContentPaddingTop(insets.top) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipsRow}
        >
          {STATUS_OPTIONS.map((opt) => {
            const active = status === opt
            return (
              <TouchableOpacity
                key={opt}
                style={[s.chip, active ? s.chipActive : null]}
                onPress={() => handleSelectStatus(opt)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                testID={`admin-status-filter-${opt}`}
              >
                <Text style={[s.chipText, active ? s.chipTextActive : null]}>
                  {getReportStatusLabelAr(opt)}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipsRow}
        >
          {TARGET_TYPE_OPTIONS.map((opt) => {
            const active = targetType === opt.value
            const key = opt.value ?? 'ALL'
            return (
              <TouchableOpacity
                key={key}
                style={[s.subChip, active ? s.subChipActive : null]}
                onPress={() => handleSelectTargetType(opt.value)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                testID={`admin-target-filter-${key}`}
              >
                <Text style={[s.subChipText, active ? s.subChipTextActive : null]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={s.skeletonList} testID="admin-reports-loading">
          <SkeletonCard fullWidth imageHeight={64} compactBody />
          <SkeletonCard fullWidth imageHeight={64} compactBody />
          <SkeletonCard fullWidth imageHeight={64} compactBody />
        </View>
      ) : isError ? (
        <EmptyState
          testID="admin-reports-error"
          icon="alert-circle-outline"
          title="تعذّر تحميل البلاغات"
          subtitle={getAdminModerationErrorMessage(error)}
          actionLabel="إعادة المحاولة"
          onAction={() => {
            void refetch()
          }}
        />
      ) : (
        <FlatList
          showsVerticalScrollIndicator={false}
          data={items}
          keyExtractor={(item) => item.representativeReportId}
          renderItem={renderItem}
          contentContainerStyle={[
            s.listContent,
            { paddingBottom: Math.max(insets.bottom, Spacing.space4) + Spacing.space4 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetch()
              }}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              testID="admin-reports-empty"
              icon="shield-checkmark-outline"
              title="لا توجد بلاغات في هذه القائمة"
              subtitle="لم يتم العثور على بلاغات مطابقة للتصفية الحالية."
            />
          }
          ListFooterComponent={
            totalPages > 1 ? (
              <View style={s.paginationRow} testID="admin-reports-pagination">
                <TouchableOpacity
                  style={[s.pageBtn, page <= 1 ? s.pageBtnDisabled : null]}
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                  activeOpacity={0.75}
                  testID="admin-reports-prev-page"
                >
                  <Text style={s.pageBtnText}>السابق</Text>
                </TouchableOpacity>
                <Text style={s.pageLabel}>
                  صفحة {page} من {totalPages}
                </Text>
                <TouchableOpacity
                  style={[s.pageBtn, page >= totalPages ? s.pageBtnDisabled : null]}
                  disabled={page >= totalPages}
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                  activeOpacity={0.75}
                  testID="admin-reports-next-page"
                >
                  <Text style={s.pageBtnText}>التالي</Text>
                </TouchableOpacity>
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
    backgroundColor: Colors.surfaceAlt,
  },
  filtersWrap: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: Spacing.space2,
    gap: Spacing.space2,
  },
  chipsRow: {
    paddingHorizontal: Spacing.space4,
    gap: Spacing.space2,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.primaryStrong,
    borderColor: Colors.primaryStrong,
  },
  chipText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.text,
    writingDirection: 'rtl',
  },
  chipTextActive: {
    color: Colors.white,
  },
  subChip: {
    minHeight: 32,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subChipActive: {
    backgroundColor: Colors.primaryTintBg,
    borderColor: Colors.primary,
  },
  subChipText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.textMuted,
    writingDirection: 'rtl',
  },
  subChipTextActive: {
    fontFamily: 'Almarai_700Bold',
    color: Colors.primaryStrong,
  },
  skeletonList: {
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  listContent: {
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.space3,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.slateSurface,
  },
  thumbPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.slateSurface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    gap: Spacing.space1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryTintBg,
  },
  typeBadgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    color: Colors.primaryStrong,
    writingDirection: 'rtl',
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.dangerBg,
  },
  countBadgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    color: Colors.error,
    writingDirection: 'rtl',
  },
  hiddenBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.warningBg,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
  },
  hiddenBadgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    color: Colors.warningText,
    writingDirection: 'rtl',
  },
  autoBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.slateSurface,
  },
  autoBadgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    color: Colors.slateText,
    writingDirection: 'rtl',
  },
  cardTitle: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.space2,
  },
  reasonText: {
    ...RTLText,
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.textMuted,
  },
  timeText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: lineHeightFor(11.5),
    color: Colors.slateMuted,
    writingDirection: 'rtl',
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.space3,
  },
  pageBtn: {
    minHeight: Spacing.touch,
    minWidth: 92,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: {
    opacity: 0.45,
  },
  pageBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.text,
    writingDirection: 'rtl',
  },
  pageLabel: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.textMuted,
    writingDirection: 'rtl',
  },
})
