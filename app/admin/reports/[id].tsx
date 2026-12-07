import React, { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQueryClient } from '@tanstack/react-query'
import { adminModerationApi } from '../../../src/api/adminModeration'
import {
  FloatingGlassTopBar,
  getFloatingTopBarContentPaddingTop,
} from '../../../src/components/navigation/FloatingGlassTopBar'
import { EmptyState } from '../../../src/components/ui/EmptyState'
import { SkeletonCard } from '../../../src/components/ui/SkeletonCard'
import { AdminDirectModerationCard, AdminGuardView } from '../../../src/components/admin'
import { Colors } from '../../../src/constants/colors'
import { Radius } from '../../../src/constants/radius'
import { RTLText } from '../../../src/constants/rtl'
import { Spacing } from '../../../src/constants/spacing'
import { lineHeightFor } from '../../../src/constants/typography'
import {
  invalidateAdminReportQueries,
  useAdminReportDetail,
} from '../../../src/hooks/useAdminModeration'
import { useAuthStore } from '../../../src/store/authStore'
import { toastService } from '../../../src/store/toastStore'
import {
  ADMIN_NOTE_MAX_LENGTH,
  type AdminResolutionAction,
} from '../../../src/types/adminModeration.types'
import {
  ADMIN_ERROR_MESSAGES_AR,
  formatAdminTimestamp,
  getActionLabelAr,
  getAdminModerationErrorMessage,
  getReportReasonLabelAr,
  getReportStatusLabelAr,
  getTargetTypeLabelAr,
  isReportAlreadyResolvedError,
  validateResolveDecision,
} from '../../../src/utils/adminModerationErrors'
import { isAdmin, isStaff } from '../../../src/utils/adminRole'

const STAFF_ACTIONS: readonly AdminResolutionAction[] = [
  'DISMISS',
  'HIDE_TARGET',
  'SUSPEND_OWNER',
]

export default function AdminReportDetailScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const user = useAuthStore((s) => s.user)
  const allowed = isStaff(user?.role)
  const admin = isAdmin(user?.role)

  const [selectedAction, setSelectedAction] = useState<AdminResolutionAction | null>(null)
  const [note, setNote] = useState('')
  const [suspendDaysText, setSuspendDaysText] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [noteError, setNoteError] = useState<string | null>(null)
  const [suspendDaysError, setSuspendDaysError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const { data, isLoading, isError, error, refetch } = useAdminReportDetail(id, allowed)

  if (!allowed) {
    return <AdminGuardView title="تفاصيل البلاغ" />
  }

  const availableActions: readonly AdminResolutionAction[] = admin
    ? [...STAFF_ACTIONS, 'BAN_OWNER']
    : STAFF_ACTIONS

  const handleSubmitDecision = () => {
    if (!id || !data || submitting) return

    const validation = validateResolveDecision({
      action: selectedAction,
      note,
      suspendDaysText,
      role: user?.role,
    })

    setActionError(validation.actionError ?? null)
    setNoteError(validation.noteError ?? null)
    setSuspendDaysError(validation.suspendDaysError ?? null)

    if (!validation.isValid || !selectedAction) {
      return
    }

    const actionLabel = getActionLabelAr(selectedAction)
    const targetLabel =
      data.targetPreview.title?.trim() ||
      `${getTargetTypeLabelAr(data.report.targetType)} (${data.report.targetId})`
    const daysDetail =
      selectedAction === 'SUSPEND_OWNER' && validation.parsedSuspendDays
        ? ` لمدة ${validation.parsedSuspendDays} يوم`
        : ''

    toastService.confirm({
      title: `تأكيد: ${actionLabel}`,
      message: `هل أنت متأكد من تنفيذ "${actionLabel}${daysDetail}" على الهدف "${targetLabel}"؟`,
      intent: selectedAction === 'DISMISS' ? 'primary' : 'danger',
      confirmLabel: 'تأكيد التنفيذ',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        setSubmitting(true)
        try {
          await adminModerationApi.resolveReport(id, {
            action: selectedAction,
            note: note.trim(),
            ...(selectedAction === 'SUSPEND_OWNER' && validation.parsedSuspendDays !== undefined
              ? { suspendDays: validation.parsedSuspendDays }
              : {}),
          })
          invalidateAdminReportQueries(queryClient, id)
          toastService.show({
            kind: 'success',
            title: `تم تنفيذ القرار (${actionLabel}) بنجاح`,
          })
          router.back()
        } catch (err: unknown) {
          if (isReportAlreadyResolvedError(err)) {
            toastService.show({
              kind: 'info',
              title: ADMIN_ERROR_MESSAGES_AR.REPORT_ALREADY_RESOLVED,
            })
            invalidateAdminReportQueries(queryClient, id)
          } else {
            toastService.show({
              kind: 'error',
              title: getAdminModerationErrorMessage(err),
            })
          }
        } finally {
          setSubmitting(false)
        }
      },
    })
  }

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      testID="admin-report-detail-screen"
    >
      <FloatingGlassTopBar
        title="تفاصيل البلاغ"
        topInset={insets.top}
        onBack={() => router.back()}
        testID="admin-report-detail-top-bar"
        surfaceTestID="admin-report-detail-top-bar-surface"
        backTestID="admin-report-detail-back"
        spacerTestID="admin-report-detail-top-bar-spacer"
      />

      {isLoading ? (
        <View
          style={[s.skeletonWrap, { paddingTop: getFloatingTopBarContentPaddingTop(insets.top) }]}
          testID="admin-report-detail-loading"
        >
          <SkeletonCard fullWidth imageHeight={120} />
          <SkeletonCard fullWidth imageHeight={80} compactBody />
        </View>
      ) : isError || !data ? (
        <View style={{ flex: 1, paddingTop: getFloatingTopBarContentPaddingTop(insets.top) }}>
          <EmptyState
            testID="admin-report-detail-error"
            icon="alert-circle-outline"
            title="تعذّر تحميل تفاصيل البلاغ"
            subtitle={getAdminModerationErrorMessage(error)}
            actionLabel="إعادة المحاولة"
            onAction={() => {
              void refetch()
            }}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            s.content,
            {
              paddingTop: getFloatingTopBarContentPaddingTop(insets.top),
              paddingBottom: Math.max(insets.bottom, Spacing.space4) + Spacing.space6,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Target preview card */}
          <View style={s.card} testID="admin-detail-preview-card">
            <View style={s.badgesRow}>
              <View style={s.typeBadge}>
                <Text style={s.typeBadgeText}>{getTargetTypeLabelAr(data.report.targetType)}</Text>
              </View>
              <View style={s.statusBadge}>
                <Text style={s.statusBadgeText}>{getReportStatusLabelAr(data.report.status)}</Text>
              </View>
              {data.targetPreview.hiddenByModeration || data.targetPreview.isDeleted ? (
                <View style={s.hiddenBadge} testID="admin-detail-hidden-flag">
                  <Text style={s.hiddenBadgeText}>مخفي / محذوف</Text>
                </View>
              ) : null}
              {!data.targetPreview.exists ? (
                <View style={s.hiddenBadge}>
                  <Text style={s.hiddenBadgeText}>غير موجود حالياً</Text>
                </View>
              ) : null}
            </View>

            {data.targetPreview.firstImage ? (
              <Image
                source={{ uri: data.targetPreview.firstImage }}
                style={s.previewImage}
                contentFit="cover"
              />
            ) : null}

            <Text style={s.previewTitle} numberOfLines={2}>
              {data.targetPreview.title?.trim() ||
                `${getTargetTypeLabelAr(data.report.targetType)} #${data.report.targetId}`}
            </Text>
            <Text style={s.metaSubText}>
              تاريخ البلاغ: {formatAdminTimestamp(data.report.createdAt)}
            </Text>
          </View>

          {/* Target reports reasons/details (NO reporterId ever displayed) */}
          <View style={s.card} testID="admin-detail-reports-list">
            <Text style={s.sectionTitle}>
              تفاصيل البلاغات ({data.targetReports.length})
            </Text>
            {data.targetReports.map((entry, idx) => (
              <View
                key={`${entry.createdAt}-${idx}`}
                style={[s.reportEntry, idx > 0 ? s.reportEntryBorder : null]}
              >
                <View style={s.reportEntryHeader}>
                  <Text style={s.reportReason}>{getReportReasonLabelAr(entry.reason)}</Text>
                  <Text style={s.reportTime}>{formatAdminTimestamp(entry.createdAt)}</Text>
                </View>
                {entry.details ? (
                  <Text style={s.reportDetails}>{entry.details}</Text>
                ) : null}
              </View>
            ))}
          </View>

          {/* Owner info (masked by server; never unmasked) */}
          {data.targetPreview.owner ? (
            <View style={s.card} testID="admin-detail-owner-card">
              <Text style={s.sectionTitle}>بيانات صاحب المحتوى (مقنّعة)</Text>
              <Text style={s.ownerName}>
                {data.targetPreview.owner.displayName ||
                  data.targetPreview.owner.username ||
                  'مستخدم'}
              </Text>
              {data.targetPreview.owner.username ? (
                <Text style={s.metaSubText}>@{data.targetPreview.owner.username}</Text>
              ) : null}
              {data.targetPreview.owner.phone ? (
                <Text style={s.metaSubText} testID="admin-detail-owner-phone">
                  الهاتف: {data.targetPreview.owner.phone}
                </Text>
              ) : null}
              {data.targetPreview.owner.email ? (
                <Text style={s.metaSubText} testID="admin-detail-owner-email">
                  البريد: {data.targetPreview.owner.email}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Owner history */}
          {data.ownerHistory ? (
            <View style={s.card} testID="admin-detail-owner-history">
              <Text style={s.sectionTitle}>سجل صاحب المحتوى</Text>
              <Text style={s.metaSubText}>
                عدد البلاغات السابقة: {data.ownerHistory.previousReportCount}
              </Text>
              {data.ownerHistory.previousAuditActions.length > 0 ? (
                data.ownerHistory.previousAuditActions.map((audit) => (
                  <View key={audit.id} style={s.auditRow}>
                    <Text style={s.auditAction}>{audit.action}</Text>
                    {audit.reason ? <Text style={s.auditReason}>{audit.reason}</Text> : null}
                    <Text style={s.reportTime}>{formatAdminTimestamp(audit.createdAt)}</Text>
                  </View>
                ))
              ) : (
                <Text style={s.metaSubText}>لا توجد إجراءات إدارية سابقة.</Text>
              )}
            </View>
          ) : null}

          {/* Direct hide/restore moderation actions */}
          <AdminDirectModerationCard
            targetType={data.report.targetType}
            targetId={data.report.targetId}
            targetModel={data.report.targetModel}
            targetPreview={data.targetPreview}
            onActionCompleted={() => {
              invalidateAdminReportQueries(queryClient, id)
              void refetch()
            }}
          />

          {/* Decision section */}
          {data.report.status !== 'OPEN' ? (
            <View style={s.resolvedCard} testID="admin-detail-resolved-banner">
              <Ionicons name="checkmark-circle-outline" size={20} color={Colors.primaryStrong} />
              <View style={s.resolvedTextWrap}>
                <Text style={s.resolvedTitle}>
                  تمت معالجة هذا البلاغ ({getReportStatusLabelAr(data.report.status)})
                </Text>
                {data.report.action ? (
                  <Text style={s.metaSubText}>
                    القرار: {getActionLabelAr(data.report.action)}
                  </Text>
                ) : null}
                {data.report.resolutionNote ? (
                  <Text style={s.metaSubText}>الملاحظة: {data.report.resolutionNote}</Text>
                ) : null}
              </View>
            </View>
          ) : (
            <View style={s.card} testID="admin-detail-decision-card">
              <Text style={s.sectionTitle}>اتخاذ قرار بشأن البلاغ</Text>

              <View style={s.actionsGrid}>
                {availableActions.map((action) => {
                  const selected = selectedAction === action
                  const isDanger = action !== 'DISMISS'
                  return (
                    <TouchableOpacity
                      key={action}
                      style={[
                        s.actionChip,
                        selected ? (isDanger ? s.actionChipDangerSelected : s.actionChipSelected) : null,
                      ]}
                      onPress={() => {
                        setSelectedAction(action)
                        setActionError(null)
                        if (action !== 'SUSPEND_OWNER') {
                          setSuspendDaysError(null)
                        }
                      }}
                      disabled={submitting}
                      activeOpacity={0.75}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      testID={`admin-action-btn-${action}`}
                    >
                      <Text
                        style={[
                          s.actionChipText,
                          selected ? s.actionChipTextSelected : null,
                        ]}
                      >
                        {getActionLabelAr(action)}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              {actionError ? (
                <Text style={s.errorText} accessibilityRole="alert" testID="admin-action-error">
                  {actionError}
                </Text>
              ) : null}

              {selectedAction === 'SUSPEND_OWNER' ? (
                <View style={s.inputWrap}>
                  <Text style={s.inputLabel}>مدة الإيقاف بالأيام (1 إلى 365)</Text>
                  <TextInput
                    style={[s.daysInput, suspendDaysError ? s.inputError : null]}
                    value={suspendDaysText}
                    onChangeText={(txt) => {
                      setSuspendDaysText(txt.replace(/[^0-9]/g, ''))
                      if (suspendDaysError) setSuspendDaysError(null)
                    }}
                    placeholder="مثال: 7"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="number-pad"
                    maxLength={3}
                    editable={!submitting}
                    testID="admin-suspend-days-input"
                    accessibilityLabel="مدة الإيقاف بالأيام"
                  />
                  {suspendDaysError ? (
                    <Text
                      style={s.errorText}
                      accessibilityRole="alert"
                      testID="admin-suspend-days-error"
                    >
                      {suspendDaysError}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              <View style={s.inputWrap}>
                <View style={s.inputHeader}>
                  <Text style={s.inputLabel}>ملاحظة القرار (مطلوبة)</Text>
                  <Text style={s.counter}>
                    {note.length}/{ADMIN_NOTE_MAX_LENGTH}
                  </Text>
                </View>
                <TextInput
                  style={[s.noteInput, noteError ? s.inputError : null]}
                  value={note}
                  onChangeText={(txt) => {
                    setNote(txt)
                    if (noteError) setNoteError(null)
                  }}
                  placeholder="اكتب ملاحظة واضحة توثّق سبب القرار (1 إلى 500 حرف)..."
                  placeholderTextColor={Colors.placeholder}
                  multiline
                  maxLength={ADMIN_NOTE_MAX_LENGTH}
                  editable={!submitting}
                  testID="admin-resolve-note-input"
                  accessibilityLabel="ملاحظة القرار"
                />
                {noteError ? (
                  <Text style={s.errorText} accessibilityRole="alert" testID="admin-note-error">
                    {noteError}
                  </Text>
                ) : null}
              </View>

              <TouchableOpacity
                style={[s.submitBtn, submitting ? s.submitBtnDisabled : null]}
                onPress={handleSubmitDecision}
                disabled={submitting}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="تنفيذ القرار"
                testID="admin-resolve-submit-btn"
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={s.submitBtnText}>تنفيذ القرار</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
  },
  skeletonWrap: {
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  content: {
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.space4,
    gap: Spacing.space2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryTintBg,
  },
  typeBadgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: lineHeightFor(11.5),
    color: Colors.primaryStrong,
    writingDirection: 'rtl',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.slateSurface,
  },
  statusBadgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: lineHeightFor(11.5),
    color: Colors.slateText,
    writingDirection: 'rtl',
  },
  hiddenBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.warningBg,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
  },
  hiddenBadgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: lineHeightFor(11.5),
    color: Colors.warningText,
    writingDirection: 'rtl',
  },
  previewImage: {
    width: '100%',
    height: 160,
    borderRadius: Radius.md,
    backgroundColor: Colors.slateSurface,
  },
  previewTitle: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: lineHeightFor(16),
    color: Colors.text,
  },
  sectionTitle: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 15,
    lineHeight: lineHeightFor(15),
    color: Colors.text,
  },
  metaSubText: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.textMuted,
  },
  ownerName: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 14.5,
    lineHeight: lineHeightFor(14.5),
    color: Colors.text,
  },
  reportEntry: {
    paddingVertical: Spacing.space2,
    gap: 4,
  },
  reportEntryBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  reportEntryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.space2,
  },
  reportReason: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.text,
  },
  reportTime: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: lineHeightFor(11.5),
    color: Colors.slateMuted,
    writingDirection: 'rtl',
  },
  reportDetails: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.textMuted,
  },
  auditRow: {
    paddingTop: Spacing.space2,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 2,
  },
  auditAction: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.text,
  },
  auditReason: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.textMuted,
  },
  resolvedCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space3,
    backgroundColor: Colors.primaryTintBg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.primaryBorderLight,
    padding: Spacing.space4,
  },
  resolvedTextWrap: {
    flex: 1,
    gap: 4,
  },
  resolvedTitle: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.primaryStrong,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.space2,
  },
  actionChip: {
    minHeight: Spacing.touch,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionChipSelected: {
    backgroundColor: Colors.primaryStrong,
    borderColor: Colors.primaryStrong,
  },
  actionChipDangerSelected: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  actionChipText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.text,
    writingDirection: 'rtl',
  },
  actionChipTextSelected: {
    color: Colors.white,
  },
  inputWrap: {
    gap: Spacing.space1,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputLabel: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.text,
  },
  counter: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: lineHeightFor(11.5),
    color: Colors.textMuted,
  },
  daysInput: {
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  noteInput: {
    minHeight: 88,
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
    textAlignVertical: 'top',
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
  submitBtn: {
    marginTop: Spacing.space1,
    minHeight: Spacing.touch,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14.5,
    lineHeight: lineHeightFor(14.5),
    color: Colors.white,
    writingDirection: 'rtl',
  },
})
