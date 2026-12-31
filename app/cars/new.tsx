import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native'
import { router, Stack } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { WizardStickyFooter } from '../../src/components/ui/WizardStickyFooter'
import { WizardKeyboardScrollView } from '../../src/components/wizard/WizardKeyboardScrollView'
import { WizardStepTransition } from '../../src/components/wizard/WizardStepTransition'

import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { Spacing } from '../../src/constants/spacing'
import { GlassNavBar } from '../../src/components/ui/GlassNavBar'
import { AppButton } from '../../src/components/ui/AppButton'
import { Stepper } from '../../src/components/ui/Stepper'
import { confirmClearDraft } from '../../src/utils/confirmClearDraft'
import { useCarWizardStore } from '../../src/store/carWizardStore'
import { useCarFormLogic } from '../../src/hooks/useCarFormLogic'
import { getWizardContentPaddingTop } from '../../src/utils/wizardHelpers'
import { useWizardScrollToTop } from '../../src/hooks/useWizardScrollToTop'
import { useWizardExitGuard, useEditDirtyBaseline } from '../../src/hooks/useWizardExitGuard'
import { hasMeaningfulCarData } from '../../src/components/ui/DraftResumePrompt'
import { PublishSuccessView } from '../../src/components/publish/PublishSuccessView'

import { CarStep1Type } from '../../src/components/cars/wizard/CarStep1Type'
import { CarStep2Images } from '../../src/components/cars/wizard/CarStep2Images'
import { CarStep3Details } from '../../src/components/cars/wizard/CarStep3Details'
import { CarStep4Location } from '../../src/components/cars/wizard/CarStep4Location'
import { CarStep5Review } from '../../src/components/cars/wizard/CarStep5Review'
import { validateCarStep } from '../../src/features/listing-form/sections/cars/validate'
import { useSaveCar, type SavedCar } from '../../src/features/listing-form/sections/cars/useSaveCar'
import { CarFormField } from '../../src/types/carForm.types'

import { useProfilePhoneGuard } from '../../src/hooks/useProfilePhoneGuard'
import { ProfilePhoneGuardView } from '../../src/components/profile/ProfilePhoneGuardView'
import { Shadows } from '../../src/constants/shadows'
import { Typography } from '../../src/constants/typography'
import { useEndEditOnLeave } from '../../src/store/draftAside'

const TOTAL_STEPS = 5

export default function NewCarListingScreen() {
  useEndEditOnLeave(useCarWizardStore)
  const insets = useSafeAreaInsets()
  const { hasPhone } = useProfilePhoneGuard()

  const [publishSuccess, setPublishSuccess] = useState<SavedCar | null>(null)

  const {
    currentStep,
    formData,
    isDraft,
    setStep,
    nextStep: storeNextStep,
    prevStep,
    updateField,
    resetForm,
  } = useCarWizardStore()

  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  const formLogic = useCarFormLogic(formData, updateField)

  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  // Wrapper around updateField that clears errors
  const setFormFieldAndClearError = <K extends CarFormField>(field: K, value: any) => {
    updateField(field, value)
    clearFieldError(field)
  }

  const scrollViewRef = useWizardScrollToTop(currentStep)

  const validateCurrentStep = () => {
    const result = validateCarStep(currentStep, formData)
    setErrors(result.errors)
    return result.isValid
  }

  const handleNext = () => {
    if (!validateCurrentStep()) return

    if (currentStep < TOTAL_STEPS) {
      storeNextStep()
    } else {
      save()
    }
  }

  const { save, isSubmitting, uploadProgress } = useSaveCar({
    onFieldErrors: (fieldErrors, step) => {
      setErrors((prev) => ({ ...prev, ...fieldErrors }))
      if (step !== null) setStep(step)
    },
    onSaved: setPublishSuccess,
  })
  const isEditMode = Boolean(formData.editMode)
  const isEditDirty = useEditDirtyBaseline(isEditMode, formData, formData.editListingId ?? null)
  const hasCreateData = hasMeaningfulCarData({ formData })

  const { handleBack: handlePrev } = useWizardExitGuard({
    currentStep,
    isEditMode,
    hasData: hasCreateData,
    isDirty: isEditDirty,
    isSubmitting,
    isPublished: Boolean(publishSuccess),
    disabled: !hasPhone && !isEditMode,
    onPrevStep: prevStep,
  })

  const handleClearDraft = () => {
    confirmClearDraft(() => {
      resetForm()
      setErrors({})
    })
  }

  const getStepTitle = () => {
    switch (currentStep) {
      case 1:
        return 'النوع والوصف'
      case 2:
        return 'الصور'
      case 3:
        return 'المواصفات الفنية'
      case 4:
        return 'السعر والموقع'
      case 5:
        return 'مراجعة وتأكيد النشر'
      default:
        return 'إضافة سيارة'
    }
  }

  if (!hasPhone && !formData.editMode) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ProfilePhoneGuardView
          title="إضافة إعلان سيارة"
          onBack={() => router.back()}
        />
      </>
    )
  }

  if (publishSuccess) {
    return (
      <View style={s.successRoot}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" />
        <PublishSuccessView
          title={publishSuccess.isEdit ? 'تم حفظ التعديلات بنجاح!' : 'تم نشر إعلانك بنجاح!'}
          subtitle={
            publishSuccess.isEdit
              ? 'تم تحديث بيانات السيارة بنجاح في سوق ون.'
              : 'إعلان سيارتك متاح الآن للمشترين في سوق ون بسلطنة عُمان. يمكنك متابعة المشاهدات والرسائل من لوحة تحكمك.'
          }
          primaryAction={{
            label: 'عرض الإعلان',
            onPress: () => {
              const targetId = publishSuccess.listingId
              resetForm()
              if (targetId) {
                router.replace(`/cars/${targetId}`)
              } else {
                router.replace('/cars/browse')
              }
            },
            testID: 'publish-success-primary-btn',
          }}
          secondaryAction={{
            label: publishSuccess.isEdit ? 'الرجوع' : 'إضافة سيارة أخرى',
            onPress: () => {
              resetForm()
              if (publishSuccess.isEdit) {
                router.back()
              } else {
                setPublishSuccess(null)
              }
            },
            testID: 'publish-success-secondary-btn',
          }}
          tertiaryAction={{
            label: 'العودة للرئيسية',
            onPress: () => {
              resetForm()
              router.replace('/')
            },
            testID: 'publish-success-tertiary-btn',
          }}
          onHardwareBack={() => {
            resetForm()
            if (publishSuccess.isEdit) {
              router.back()
            } else {
              router.replace('/')
            }
            return true
          }}
        />
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[s.root, { paddingBottom: insets.bottom }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" />

        <GlassNavBar
          title={formData.editMode ? 'تعديل إعلان السيارة' : 'إضافة إعلان سيارة'}
          paddingTop={insets.top}
          onBackPress={handlePrev}
          actions={[
            { icon: 'chatbubble-outline', onPress: () => router.push('/(tabs)/chat' as any), accessibilityLabel: 'الرسائل' },
            { icon: 'notifications-outline', onPress: () => router.push('/profile/notifications' as any), accessibilityLabel: 'الإشعارات' },
          ]}
        />

        <WizardKeyboardScrollView
          ref={scrollViewRef}
          style={s.scrollView}
          contentContainerStyle={[s.content, { paddingTop: getWizardContentPaddingTop(insets.top) }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Stepper Header */}
          <Stepper currentStep={currentStep} totalSteps={TOTAL_STEPS} title={getStepTitle()} variant="light" />

          {/* Draft Auto-Save Bar */}
          <View style={s.draftBar}>
            <View style={s.draftBadge}>
              <View style={s.draftIconWrap}>
                <Ionicons name="cloud-done-outline" size={13} color={Colors.emerald} />
              </View>
              <Text style={s.draftBadgeTxt}>يتم حفظ مسودتك تلقائياً</Text>
            </View>
            {!formData.editMode && (
              <TouchableOpacity
                style={s.clearDraftBtn}
                onPress={handleClearDraft}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={s.clearDraftTxt}>مسح والبدء من جديد</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* ═══════════════ STEP COMPONENTS ═══════════════ */}
          <WizardStepTransition stepKey={currentStep}>
            {currentStep === 1 && (
              <CarStep1Type
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
              />
            )}

            {currentStep === 2 && (
              <CarStep2Images
                images={formData.images}
                existingImages={formData.existingImages || []}
                errors={errors}
                isUploading={formLogic.isUploading}
                onPickImages={formLogic.handlePickImages}
                onRemoveNewImage={formLogic.handleRemoveNewImage}
                onRemoveExistingImage={formLogic.handleRemoveExistingImage}
                onMakePrimaryNew={formLogic.handleMakePrimaryNew}
                onMakePrimaryExisting={formLogic.handleMakePrimaryExisting}
              />
            )}

            {currentStep === 3 && (
              <CarStep3Details
                formData={formData}
                errors={errors}
                customFeatureInput={formLogic.customFeatureInput}
                onChangeCustomFeatureInput={formLogic.setCustomFeatureInput}
                onToggleFeature={formLogic.handleToggleFeature}
                onAddCustomFeature={formLogic.handleAddCustomFeature}
                onRemoveFeature={formLogic.handleRemoveFeature}
                onUpdateField={setFormFieldAndClearError}
              />
            )}

            {currentStep === 4 && (
              <CarStep4Location
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
                onLocationChange={formLogic.handleLocationChange}
              />
            )}

            {currentStep === 5 && (
              <CarStep5Review
                formData={formData}
                onEditStep={setStep}
              />
            )}
          </WizardStepTransition>
        </WizardKeyboardScrollView>

        {/* ── STICKY FOOTER NAVIGATION ── */}
        <WizardStickyFooter paddingBottom={Math.max(insets.bottom, 12)}>
          {uploadProgress.total > 0 ? (
            <Text testID="car-upload-progress-text" style={s.uploadProgressTxt}>
              {`جاري رفع الصور ${uploadProgress.done} من ${uploadProgress.total}`}
            </Text>
          ) : null}
          {currentStep > 1 ? (
            <View style={s.footerBtnGroup}>
              <AppButton
                title="السابق"
                variant="glass"
                size="sm"
                onPress={handlePrev}
                style={s.prevBtn}
              />
              <View style={{ flex: 1 }}>
                <AppButton
                  testID="car-wizard-submit-btn"
                  title={currentStep === TOTAL_STEPS ? (formData.editMode ? 'حفظ التعديلات' : 'نشر الإعلان الآن') : 'متابعة الخطوة التالية'}
                  size="sm"
                  onPress={handleNext}
                  loading={isSubmitting}
                  disabled={isSubmitting}
                />
              </View>
            </View>
          ) : (
            <AppButton
              title="متابعة الخطوة التالية"
              size="sm"
              onPress={handleNext}
              loading={isSubmitting}
              disabled={isSubmitting}
            />
          )}
        </WizardStickyFooter>
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
  },
  successRoot: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.space4 - 4,
    paddingBottom: 136,
  },
  draftBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: Spacing.space3,
    ...Shadows.draftBadge,
  },
  draftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  draftIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftBadgeTxt: {
    ...Typography.small.bold,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  clearDraftBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.errorSoft06,
  },
  clearDraftTxt: {
    ...Typography.tiny.bold,
    color: Colors.error,
  },
  footerBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prevBtn: {
    minWidth: 80,
  },
  uploadProgressTxt: {
    ...Typography.small.bold,
    color: Colors.primary,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: Spacing.space2,
  },
})
