import React, { useState } from 'react'
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { adminModerationApi } from '../../api/adminModeration'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'
import { toastService } from '../../store/toastStore'
import {
  ADMIN_REASON_MAX_LENGTH,
  type AdminReportTargetPreview,
} from '../../types/adminModeration.types'
import type { ReportTargetType, ReportableListingModel } from '../../types/moderation.types'
import {
  getAdminModerationErrorMessage,
  getTargetTypeLabelAr,
  validateModerationReason,
} from '../../utils/adminModerationErrors'

interface AdminDirectModerationCardProps {
  targetType: ReportTargetType
  targetId: string
  targetModel: ReportableListingModel | null
  targetPreview: AdminReportTargetPreview
  onActionCompleted: () => void
}

export function AdminDirectModerationCard({
  targetType,
  targetId,
  targetModel,
  targetPreview,
  onActionCompleted,
}: AdminDirectModerationCardProps) {
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState<'hide' | 'restore' | null>(null)

  const canHideListing = targetType === 'LISTING' && Boolean(targetModel)
  const canRestoreListing = canHideListing
  const canHideReview = targetType === 'REVIEW'
  const canRestoreReview = targetType === 'REVIEW'
  const canHideMessage = targetType === 'MESSAGE'

  if (!canHideListing && !canHideReview && !canHideMessage) {
    return null
  }

  const targetLabel = targetPreview.title?.trim() || `${getTargetTypeLabelAr(targetType)} (${targetId})`

  const runDirectAction = (mode: 'hide' | 'restore') => {
    if (busyAction) return
    const check = validateModerationReason(reason)
    if (!check.isValid) {
      setReasonError(check.error ?? 'يرجى كتابة سبب الإجراء')
      return
    }
    setReasonError(null)

    const actionVerb = mode === 'hide' ? 'إخفاء المحتوى' : 'استرجاع المحتوى'
    toastService.confirm({
      title: `تأكيد ${actionVerb}`,
      message: `هل أنت متأكد من ${actionVerb} للهدف: "${targetLabel}"؟`,
      intent: mode === 'hide' ? 'danger' : 'primary',
      confirmLabel: mode === 'hide' ? 'تأكيد الإخفاء' : 'تأكيد الاسترجاع',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        setBusyAction(mode)
        try {
          let alreadyInState = false
          const trimmedReason = reason.trim()

          if (targetType === 'LISTING' && targetModel) {
            const res =
              mode === 'hide'
                ? await adminModerationApi.hideListing(targetModel, targetId, { reason: trimmedReason })
                : await adminModerationApi.restoreListing(targetModel, targetId, { reason: trimmedReason })
            alreadyInState = Boolean(res.data.alreadyInState)
          } else if (targetType === 'REVIEW') {
            const res =
              mode === 'hide'
                ? await adminModerationApi.hideReview(targetId, { reason: trimmedReason })
                : await adminModerationApi.restoreReview(targetId, { reason: trimmedReason })
            alreadyInState = Boolean(res.data.alreadyInState)
          } else if (targetType === 'MESSAGE' && mode === 'hide') {
            const res = await adminModerationApi.hideMessage(targetId, { reason: trimmedReason })
            alreadyInState = Boolean(res.data.alreadyInState)
          }

          setReason('')
          if (alreadyInState) {
            toastService.show({
              kind: 'info',
              title: mode === 'hide' ? 'المحتوى مخفي بالفعل' : 'المحتوى ظاهر بالفعل',
            })
          } else {
            toastService.show({
              kind: 'success',
              title: mode === 'hide' ? 'تم إخفاء المحتوى بنجاح' : 'تم استرجاع المحتوى بنجاح',
            })
          }
          onActionCompleted()
        } catch (err: unknown) {
          toastService.show({
            kind: 'error',
            title: getAdminModerationErrorMessage(err),
          })
        } finally {
          setBusyAction(null)
        }
      },
    })
  }

  return (
    <View style={s.card} testID="admin-direct-moderation-card">
      <Text style={s.sectionTitle}>إجراء مباشر على المحتوى</Text>
      <Text style={s.sectionHint}>
        {canHideMessage
          ? 'يمكن إخفاء الرسالة المخالفة مباشرة (لا يوجد استرجاع للرسائل المخفية).'
          : 'يمكنك إخفاء أو استرجاع المحتوى مباشرة مع تسجيل السبب في سجل التدقيق.'}
      </Text>

      <View style={s.inputWrap}>
        <View style={s.inputHeader}>
          <Text style={s.inputLabel}>سبب الإجراء المباشر (مطلوب)</Text>
          <Text style={s.counter}>
            {reason.length}/{ADMIN_REASON_MAX_LENGTH}
          </Text>
        </View>
        <TextInput
          style={[s.input, reasonError ? s.inputError : null]}
          value={reason}
          onChangeText={(txt) => {
            setReason(txt)
            if (reasonError) setReasonError(null)
          }}
          placeholder="اكتب سبب الإخفاء أو الاسترجاع (1 إلى 300 حرف)..."
          placeholderTextColor={Colors.placeholder}
          multiline
          maxLength={ADMIN_REASON_MAX_LENGTH}
          editable={busyAction === null}
          testID="admin-direct-reason-input"
          accessibilityLabel="سبب الإجراء المباشر"
        />
        {reasonError ? (
          <Text style={s.errorText} accessibilityRole="alert" testID="admin-direct-reason-error">
            {reasonError}
          </Text>
        ) : null}
      </View>

      <View style={s.btnRow}>
        <TouchableOpacity
          style={[s.hideBtn, busyAction !== null ? s.btnDisabled : null]}
          onPress={() => runDirectAction('hide')}
          disabled={busyAction !== null}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="إخفاء المحتوى"
          testID="admin-direct-hide-btn"
        >
          {busyAction === 'hide' ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <>
              <Ionicons name="eye-off-outline" size={16} color={Colors.white} />
              <Text style={s.hideBtnText}>إخفاء المحتوى</Text>
            </>
          )}
        </TouchableOpacity>

        {canRestoreListing || canRestoreReview ? (
          <TouchableOpacity
            style={[s.restoreBtn, busyAction !== null ? s.btnDisabled : null]}
            onPress={() => runDirectAction('restore')}
            disabled={busyAction !== null}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="استرجاع المحتوى"
            testID="admin-direct-restore-btn"
          >
            {busyAction === 'restore' ? (
              <ActivityIndicator size="small" color={Colors.primaryStrong} />
            ) : (
              <>
                <Ionicons name="refresh-outline" size={16} color={Colors.primaryStrong} />
                <Text style={s.restoreBtnText}>استرجاع المحتوى</Text>
              </>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  sectionTitle: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 15,
    lineHeight: lineHeightFor(15),
    color: Colors.text,
  },
  sectionHint: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.textMuted,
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
  input: {
    minHeight: 74,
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
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.space2,
  },
  hideBtn: {
    flex: 1,
    minHeight: Spacing.touch,
    borderRadius: Radius.md,
    backgroundColor: Colors.error,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space1,
    paddingHorizontal: Spacing.space3,
  },
  hideBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.white,
    writingDirection: 'rtl',
  },
  restoreBtn: {
    flex: 1,
    minHeight: Spacing.touch,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryTintBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorderLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space1,
    paddingHorizontal: Spacing.space3,
  },
  restoreBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.primaryStrong,
    writingDirection: 'rtl',
  },
  btnDisabled: {
    opacity: 0.6,
  },
})
