import React, { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { moderationApi } from '../../api/moderation'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText, RTLTextInput } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_REASON_OPTIONS,
  type CreateReportResponse,
  type ReportReason,
  type ReportTargetType,
  type ReportableListingModel,
} from '../../types/moderation.types'
import {
  REPORT_ALREADY_REPORTED_AR,
  REPORT_SUCCESS_AR,
  getReportErrorMessage,
} from '../../utils/moderationErrors'

export interface ReportSheetProps {
  visible: boolean
  targetType: ReportTargetType
  targetId: string
  targetModel?: ReportableListingModel
  onClose: () => void
  onSubmitted?: (result: CreateReportResponse) => void
}

type SheetStatus = 'idle' | 'submitting' | 'success' | 'alreadyReported' | 'error'

function resolveSheetTitle(targetType: ReportTargetType): string {
  switch (targetType) {
    case 'LISTING':
      return 'الإبلاغ عن الإعلان'
    case 'USER':
      return 'الإبلاغ عن المستخدم'
    case 'MESSAGE':
      return 'الإبلاغ عن الرسالة'
    case 'REVIEW':
      return 'الإبلاغ عن التقييم'
  }
}

export function ReportSheet({
  visible,
  targetType,
  targetId,
  targetModel,
  onClose,
  onSubmitted,
}: ReportSheetProps) {
  const insets = useSafeAreaInsets()
  const [selectedReason, setSelectedReason] = useState<ReportReason | null>(null)
  const [details, setDetails] = useState('')
  const [status, setStatus] = useState<SheetStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (visible) {
      setSelectedReason(null)
      setDetails('')
      setStatus('idle')
      setErrorMessage(null)
    }
  }, [visible, targetType, targetId, targetModel])

  const isSubmitting = status === 'submitting'
  const isDone = status === 'success' || status === 'alreadyReported'
  const canSubmit = Boolean(selectedReason) && !isSubmitting && !isDone

  const handleRequestClose = () => {
    if (isSubmitting) return
    onClose()
  }

  const handleSelectReason = (reason: ReportReason) => {
    if (isSubmitting || isDone) return
    setSelectedReason(reason)
    if (errorMessage) {
      setErrorMessage(null)
      setStatus('idle')
    }
  }

  const handleDetailsChange = (text: string) => {
    setDetails(text.slice(0, REPORT_DETAILS_MAX_LENGTH))
    if (errorMessage) {
      setErrorMessage(null)
      setStatus('idle')
    }
  }

  const handleSubmit = async () => {
    if (!selectedReason || isSubmitting) return

    setStatus('submitting')
    setErrorMessage(null)

    try {
      const response = await moderationApi.createReport({
        targetType,
        targetId,
        targetModel: targetType === 'LISTING' ? targetModel : undefined,
        reason: selectedReason,
        details: details.trim() ? details.trim() : undefined,
      })
      const data = response.data
      if (data?.alreadyReported) {
        setStatus('alreadyReported')
      } else {
        setStatus('success')
      }
      onSubmitted?.(data)
    } catch (err: unknown) {
      setStatus('error')
      setErrorMessage(getReportErrorMessage(err))
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleRequestClose}
      testID="report-sheet-modal"
    >
      <KeyboardAvoidingView
        style={s.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={s.backdrop}
          onPress={handleRequestClose}
          accessibilityRole="button"
          accessibilityLabel="إغلاق نافذة البلاغ"
          testID="report-sheet-backdrop"
        />
        <View
          style={[s.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.space4) }]}
          testID="report-sheet-container"
        >
          <View style={s.handle} />

          <View style={s.headerRow}>
            <Text style={s.title} testID="report-sheet-title">
              {resolveSheetTitle(targetType)}
            </Text>
            <TouchableOpacity
              style={s.closeBtn}
              onPress={handleRequestClose}
              disabled={isSubmitting}
              accessibilityRole="button"
              accessibilityLabel="إغلاق"
              testID="report-sheet-close-btn"
            >
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {status === 'success' ? (
            <View style={s.resultBox} testID="report-success-state">
              <View style={[s.resultIconCircle, s.successCircle]}>
                <Ionicons name="checkmark-circle" size={36} color={Colors.primaryStrong} />
              </View>
              <Text style={s.resultTitle}>تم استلام بلاغك</Text>
              <Text style={s.resultMessage}>{REPORT_SUCCESS_AR}</Text>
              <TouchableOpacity
                style={s.primaryBtn}
                onPress={onClose}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="إغلاق"
                testID="report-done-btn"
              >
                <Text style={s.primaryBtnText}>إغلاق</Text>
              </TouchableOpacity>
            </View>
          ) : status === 'alreadyReported' ? (
            <View style={s.resultBox} testID="report-already-reported-state">
              <View style={[s.resultIconCircle, s.warningCircle]}>
                <Ionicons name="information-circle" size={36} color={Colors.warningText} />
              </View>
              <Text style={s.resultTitle}>{REPORT_ALREADY_REPORTED_AR}</Text>
              <Text style={s.resultMessage}>
                نحن نراجع بلاغك السابق بالفعل وسنتخذ الإجراء المناسب.
              </Text>
              <TouchableOpacity
                style={s.primaryBtn}
                onPress={onClose}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="حسناً"
                testID="report-done-btn"
              >
                <Text style={s.primaryBtnText}>حسناً</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={s.scrollContent}
            >
              <Text style={s.subtitle}>اختر سبب البلاغ لمساعدة فريق المراجعة:</Text>

              {status === 'error' && errorMessage ? (
                <View
                  style={s.errorBanner}
                  accessibilityRole="alert"
                  testID="report-error-banner"
                >
                  <Ionicons name="alert-circle" size={18} color={Colors.error} />
                  <Text style={s.errorBannerText}>{errorMessage}</Text>
                </View>
              ) : null}

              <View style={s.reasonsList} accessibilityRole="radiogroup">
                {REPORT_REASON_OPTIONS.map((option) => {
                  const selected = selectedReason === option.value
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[s.reasonRow, selected ? s.reasonRowSelected : null]}
                      onPress={() => handleSelectReason(option.value)}
                      disabled={isSubmitting}
                      activeOpacity={0.75}
                      accessibilityRole="radio"
                      accessibilityState={{ selected, disabled: isSubmitting }}
                      accessibilityLabel={option.labelAr}
                      testID={`report-reason-${option.value}`}
                    >
                      <View style={[s.radioOuter, selected ? s.radioOuterSelected : null]}>
                        {selected ? <View style={s.radioInner} /> : null}
                      </View>
                      <Text style={[s.reasonLabel, selected ? s.reasonLabelSelected : null]}>
                        {option.labelAr}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              <View style={s.detailsSection}>
                <View style={s.detailsHeader}>
                  <Text style={s.detailsLabel}>تفاصيل إضافية (اختياري)</Text>
                  <Text style={s.detailsCounter} testID="report-details-counter">
                    {details.length}/{REPORT_DETAILS_MAX_LENGTH}
                  </Text>
                </View>
                <TextInput
                  style={s.detailsInput}
                  value={details}
                  onChangeText={handleDetailsChange}
                  placeholder="أضف أي تفاصيل تساعدنا في مراجعة البلاغ..."
                  placeholderTextColor={Colors.placeholder}
                  multiline
                  maxLength={REPORT_DETAILS_MAX_LENGTH}
                  editable={!isSubmitting}
                  testID="report-details-input"
                  accessibilityLabel="تفاصيل إضافية للبلاغ"
                />
              </View>

              <TouchableOpacity
                style={[s.submitBtn, !canSubmit ? s.submitBtnDisabled : null]}
                onPress={handleSubmit}
                disabled={!canSubmit}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="إرسال البلاغ"
                accessibilityState={{ disabled: !canSubmit, busy: isSubmitting }}
                testID="report-submit-btn"
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={Colors.white} testID="report-submit-loader" />
                ) : (
                  <Text style={s.submitBtnText}>إرسال البلاغ</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.scrimDark45,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.space4,
    paddingTop: Spacing.space2,
    maxHeight: '88%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.border,
    marginBottom: Spacing.space2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.space2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 17,
    lineHeight: lineHeightFor(17),
    color: Colors.text,
    textAlign: 'left',
  },
  closeBtn: {
    minWidth: Spacing.touch,
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: Spacing.space3,
    paddingBottom: Spacing.space2,
    gap: Spacing.space3,
  },
  subtitle: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.textMuted,
    textAlign: 'left',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2,
  },
  errorBannerText: {
    ...RTLText,
    flex: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.dangerDarkText,
    textAlign: 'left',
  },
  reasonsList: {
    gap: Spacing.space2,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    minHeight: Spacing.touch,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  reasonRowSelected: {
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.paleMint,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.slateMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: Colors.primaryStrong,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primaryStrong,
  },
  reasonLabel: {
    ...RTLText,
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.text,
    textAlign: 'left',
  },
  reasonLabelSelected: {
    fontFamily: 'Almarai_700Bold',
    color: Colors.primaryDeep,
  },
  detailsSection: {
    gap: Spacing.space2,
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailsLabel: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.text,
    textAlign: 'left',
  },
  detailsCounter: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.textMuted,
  },
  detailsInput: {
    ...RTLTextInput,
    minHeight: 88,
    maxHeight: 140,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.text,
    textAlignVertical: 'top',
  },
  submitBtn: {
    minHeight: 48,
    borderRadius: Radius.lg,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.space1,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitBtnText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 15,
    lineHeight: lineHeightFor(15),
    color: Colors.white,
    textAlign: 'center',
  },
  resultBox: {
    alignItems: 'center',
    paddingVertical: Spacing.space5,
    gap: Spacing.space3,
  },
  resultIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCircle: {
    backgroundColor: Colors.paleMint,
  },
  warningCircle: {
    backgroundColor: Colors.warningBg,
  },
  resultTitle: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 17,
    lineHeight: lineHeightFor(17),
    color: Colors.text,
    textAlign: 'center',
  },
  resultMessage: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: Spacing.space2,
  },
  primaryBtn: {
    marginTop: Spacing.space2,
    minHeight: 48,
    minWidth: 180,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.space5,
  },
  primaryBtnText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 15,
    lineHeight: lineHeightFor(15),
    color: Colors.white,
    textAlign: 'center',
  },
})
