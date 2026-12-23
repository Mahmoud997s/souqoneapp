import React, { useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQueryClient } from '@tanstack/react-query'
import { adminModerationApi } from '../../src/api/adminModeration'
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
import {
  ADMIN_BANNED_TERMS_KEY,
  useAdminBannedTermsList,
} from '../../src/hooks/useAdminModeration'
import { useAuthStore } from '../../src/store/authStore'
import { toastService } from '../../src/store/toastStore'
import {
  BANNED_TERM_MAX_LENGTH,
  type BannedTermItem,
  type BannedTermSeverity,
} from '../../src/types/adminModeration.types'
import {
  formatAdminTimestamp,
  getAdminModerationErrorMessage,
  getSeverityLabelAr,
  validateBannedTermInput,
} from '../../src/utils/adminModerationErrors'
import { isAdmin } from '../../src/utils/adminRole'

const SEVERITY_FILTER_OPTIONS: readonly { value: BannedTermSeverity | undefined; label: string }[] = [
  { value: undefined, label: 'الكل' },
  { value: 'BLOCK', label: 'منع فوري' },
  { value: 'FLAG', label: 'تنبيه ومراجعة' },
]

export default function AdminBannedTermsScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const allowed = isAdmin(user?.role)

  const [severityFilter, setSeverityFilter] = useState<BannedTermSeverity | undefined>(undefined)
  const [page, setPage] = useState(1)
  const [newTerm, setNewTerm] = useState('')
  const [newSeverity, setNewSeverity] = useState<BannedTermSeverity>('BLOCK')
  const [termError, setTermError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const { data, isLoading, isError, error, isRefetching, refetch } = useAdminBannedTermsList({
    severity: severityFilter,
    page,
    limit: 50,
    enabled: allowed,
  })

  if (!allowed) {
    return (
      <AdminGuardView
        title="الكلمات المحظورة"
        message="إدارة الكلمات المحظورة مخصصة للمدير فقط."
      />
    )
  }

  const items = data?.items ?? []
  const totalPages = data?.meta?.totalPages ?? 1

  const handleAddTerm = async () => {
    if (adding) return
    const check = validateBannedTermInput(newTerm)
    if (!check.isValid) {
      setTermError(check.error ?? 'يرجى إدخال الكلمة')
      return
    }

    setTermError(null)
    setAdding(true)
    try {
      await adminModerationApi.createBannedTerm({
        term: newTerm.trim(),
        severity: newSeverity,
      })
      setNewTerm('')
      void queryClient.invalidateQueries({ queryKey: ADMIN_BANNED_TERMS_KEY })
      toastService.show({ kind: 'success', title: 'تمت إضافة الكلمة بنجاح' })
    } catch (err: unknown) {
      const msg = getAdminModerationErrorMessage(err)
      setTermError(msg)
      toastService.show({ kind: 'error', title: msg })
    } finally {
      setAdding(false)
    }
  }

  const handleDeleteTerm = (item: BannedTermItem) => {
    if (deletingId) return
    toastService.confirm({
      title: 'حذف الكلمة المحظورة',
      message: `هل أنت متأكد من حذف "${item.term}" من القائمة؟`,
      intent: 'danger',
      confirmLabel: 'حذف',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        setDeletingId(item.id)
        try {
          await adminModerationApi.deleteBannedTerm(item.id)
          void queryClient.invalidateQueries({ queryKey: ADMIN_BANNED_TERMS_KEY })
          toastService.show({ kind: 'success', title: 'تم حذف الكلمة بنجاح' })
        } catch (err: unknown) {
          toastService.show({
            kind: 'error',
            title: getAdminModerationErrorMessage(err),
          })
        } finally {
          setDeletingId(null)
        }
      },
    })
  }

  const renderItem = ({ item }: { item: BannedTermItem }) => {
    const isBlock = item.severity === 'BLOCK'
    return (
      <View style={s.termCard} testID={`banned-term-row-${item.id}`}>
        <View style={s.termInfo}>
          <View style={s.termHeaderRow}>
            <Text style={s.termText} numberOfLines={2}>
              {item.term}
            </Text>
            <View style={[s.severityPill, isBlock ? s.severityBlock : s.severityFlag]}>
              <Text style={[s.severityText, isBlock ? s.severityBlockText : s.severityFlagText]}>
                {getSeverityLabelAr(item.severity)}
              </Text>
            </View>
          </View>
          <Text style={s.termMeta}>
            الصيغة المطبّعة: {item.normalized} • {formatAdminTimestamp(item.createdAt)}
          </Text>
        </View>

        <TouchableOpacity
          style={s.deleteBtn}
          onPress={() => handleDeleteTerm(item)}
          disabled={deletingId !== null}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={`حذف ${item.term}`}
          testID={`banned-term-delete-${item.id}`}
        >
          {deletingId === item.id ? (
            <ActivityIndicator size="small" color={Colors.error} />
          ) : (
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
          )}
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      testID="admin-banned-terms-screen"
    >
      <FloatingGlassTopBar
        title="الكلمات المحظورة"
        topInset={insets.top}
        onBack={() => router.back()}
        testID="admin-banned-terms-top-bar"
        surfaceTestID="admin-banned-terms-top-bar-surface"
        backTestID="admin-banned-terms-back"
        spacerTestID="admin-banned-terms-top-bar-spacer"
      />

      {/* Add form */}
      <View style={[s.addCard, { paddingTop: getFloatingTopBarContentPaddingTop(insets.top) }]}>
        <Text style={s.addTitle}>إضافة كلمة جديدة</Text>
        <TextInput
          style={[s.input, termError ? s.inputError : null]}
          value={newTerm}
          onChangeText={(txt) => {
            setNewTerm(txt)
            if (termError) setTermError(null)
          }}
          placeholder="أدخل الكلمة المراد حظرها أو مراقبتها..."
          placeholderTextColor={Colors.placeholder}
          maxLength={BANNED_TERM_MAX_LENGTH}
          editable={!adding}
          testID="banned-term-input"
          accessibilityLabel="الكلمة المحظورة"
        />
        {termError ? (
          <Text style={s.errorText} accessibilityRole="alert" testID="banned-term-error">
            {termError}
          </Text>
        ) : null}

        <View style={s.addFooterRow}>
          <View style={s.severitySelector}>
            {(['BLOCK', 'FLAG'] as const).map((sev) => {
              const active = newSeverity === sev
              return (
                <TouchableOpacity
                  key={sev}
                  style={[s.sevChoice, active ? s.sevChoiceActive : null]}
                  onPress={() => setNewSeverity(sev)}
                  disabled={adding}
                  activeOpacity={0.75}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  testID={`banned-term-severity-${sev}`}
                >
                  <Text style={[s.sevChoiceText, active ? s.sevChoiceTextActive : null]}>
                    {getSeverityLabelAr(sev)}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>

          <TouchableOpacity
            style={[s.addBtn, adding ? s.btnDisabled : null]}
            onPress={() => {
              void handleAddTerm()
            }}
            disabled={adding}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="إضافة الكلمة"
            testID="banned-term-add-btn"
          >
            {adding ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <Text style={s.addBtnText}>إضافة</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter chips */}
      <View style={s.filterRow}>
        {SEVERITY_FILTER_OPTIONS.map((opt) => {
          const active = severityFilter === opt.value
          const key = opt.value ?? 'ALL'
          return (
            <TouchableOpacity
              key={key}
              style={[s.filterChip, active ? s.filterChipActive : null]}
              onPress={() => {
                setSeverityFilter(opt.value)
                setPage(1)
              }}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              testID={`banned-terms-filter-${key}`}
            >
              <Text style={[s.filterChipText, active ? s.filterChipTextActive : null]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {isLoading ? (
        <View style={s.skeletonList} testID="banned-terms-loading">
          <SkeletonCard fullWidth imageHeight={48} compactBody />
          <SkeletonCard fullWidth imageHeight={48} compactBody />
        </View>
      ) : isError ? (
        <EmptyState
          testID="banned-terms-error"
          icon="alert-circle-outline"
          title="تعذّر تحميل قائمة الكلمات المحظورة"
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
          keyExtractor={(item) => item.id}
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
              testID="banned-terms-empty"
              icon="ban-outline"
              title="لا توجد كلمات محظورة"
              subtitle="يمكنك إضافة كلمات جديدة لمنعها أو مراقبتها تلقائياً."
            />
          }
          ListFooterComponent={
            totalPages > 1 ? (
              <View style={s.paginationRow} testID="banned-terms-pagination">
                <TouchableOpacity
                  style={[s.pageBtn, page <= 1 ? s.btnDisabled : null]}
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                  activeOpacity={0.75}
                  testID="banned-terms-prev-page"
                >
                  <Text style={s.pageBtnText}>السابق</Text>
                </TouchableOpacity>
                <Text style={s.pageLabel}>
                  صفحة {page} من {totalPages}
                </Text>
                <TouchableOpacity
                  style={[s.pageBtn, page >= totalPages ? s.btnDisabled : null]}
                  disabled={page >= totalPages}
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                  activeOpacity={0.75}
                  testID="banned-terms-next-page"
                >
                  <Text style={s.pageBtnText}>التالي</Text>
                </TouchableOpacity>
              </View>
            ) : undefined
          }
        />
      )}
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
  },
  addCard: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    padding: Spacing.space4,
    gap: Spacing.space2,
  },
  addTitle: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: lineHeightFor(13.5),
    color: Colors.text,
  },
  input: {
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontFamily: 'Almarai_400Regular',
    fontSize: 13.5,
    lineHeight: lineHeightFor(13.5),
    color: Colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    textAlignVertical: 'center',
  },
  inputError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerBg,
  },
  errorText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.error,
  },
  addFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.space2,
  },
  severitySelector: {
    flexDirection: 'row',
    gap: Spacing.space2,
    flex: 1,
  },
  sevChoice: {
    minHeight: 38,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sevChoiceActive: {
    backgroundColor: Colors.primaryTintBg,
    borderColor: Colors.primary,
  },
  sevChoiceText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.textMuted,
    writingDirection: 'rtl',
  },
  sevChoiceTextActive: {
    color: Colors.primaryStrong,
  },
  addBtn: {
    minHeight: Spacing.touch,
    minWidth: 88,
    paddingHorizontal: Spacing.space4,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: lineHeightFor(13.5),
    color: Colors.white,
    writingDirection: 'rtl',
  },
  btnDisabled: {
    opacity: 0.55,
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space2,
  },
  filterChip: {
    minHeight: 34,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: Colors.primaryStrong,
    borderColor: Colors.primaryStrong,
  },
  filterChipText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.text,
    writingDirection: 'rtl',
  },
  filterChipTextActive: {
    color: Colors.white,
  },
  skeletonList: {
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  listContent: {
    padding: Spacing.space4,
    gap: Spacing.space2,
  },
  termCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.space3,
  },
  termInfo: {
    flex: 1,
    gap: 4,
  },
  termHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.space2,
  },
  termText: {
    ...RTLText,
    flex: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.text,
  },
  severityPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  severityBlock: {
    backgroundColor: Colors.dangerBg,
  },
  severityFlag: {
    backgroundColor: Colors.warningBg,
  },
  severityText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: lineHeightFor(11),
    writingDirection: 'rtl',
  },
  severityBlockText: {
    color: Colors.error,
  },
  severityFlagText: {
    color: Colors.warningText,
  },
  termMeta: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: lineHeightFor(11.5),
    color: Colors.textMuted,
  },
  deleteBtn: {
    minWidth: Spacing.touch,
    minHeight: Spacing.touch,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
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
