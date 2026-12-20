import React, { useState, useEffect, useRef } from 'react'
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
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { WizardStickyFooter } from '../../src/components/ui/WizardStickyFooter'
import { WizardKeyboardScrollView } from '../../src/components/wizard/WizardKeyboardScrollView'
import { WizardStepTransition } from '../../src/components/wizard/WizardStepTransition'
import { invalidatePartListingQueries } from '../../src/screens/parts/hooks/partQueryKeys'
import { PublishSuccessView } from '../../src/components/publish/PublishSuccessView'
import { useWizardImageReconciliation } from '../../src/hooks/useWizardImageReconciliation'
import { partsImageReconciliationAdapter } from '../../src/utils/imageReconciliation'
import { logWarn } from '../../src/utils/safeLog'

import { Colors } from '../../src/constants/colors'
import { Spacing } from '../../src/constants/spacing'
import { GlassNavBar } from '../../src/components/ui/GlassNavBar'
import { AppButton } from '../../src/components/ui/AppButton'
import { Stepper } from '../../src/components/ui/Stepper'
import { toastService } from '../../src/store/toastStore'
import { forgetOwnNewListing, rememberOwnNewListing } from '../../src/features/home/store/ownNewListingStore'
import { useAuthStore } from '../../src/store/authStore'
import { confirmClearDraft } from '../../src/utils/confirmClearDraft'
import { partsApi } from '../../src/api/parts'
import { carsApi, CarBrand } from '../../src/api/cars'
import { usePartWizardStore, PartFormData } from '../../src/store/partWizardStore'
import { buildPartListingPayload, uploadPartImagesForCreate } from '../../src/utils/parts/partWizardSubmitHelpers'
import { getPublishRateLimitErrorMessage } from '../../src/utils/publishRateLimitError'
import { handlePublishMutationError, showPublishErrorDialog } from '../../src/utils/publishErrorDialog'
import { usePartFormLogic } from '../../src/hooks/usePartFormLogic'
import { validateStep } from '../../src/hooks/usePartValidation'

import { PartStep1Category } from '../../src/components/parts/wizard/PartStep1Category'
import { PartStep2Images } from '../../src/components/parts/wizard/PartStep2Images'
import { PartStep3Details } from '../../src/components/parts/wizard/PartStep3Details'
import { PartStep4Compatibility } from '../../src/components/parts/wizard/PartStep4Compatibility'
import { PartStep5Pricing } from '../../src/components/parts/wizard/PartStep5Pricing'
import { PartStep6Review } from '../../src/components/parts/wizard/PartStep6Review'
import { useProfilePhoneGuard } from '../../src/hooks/useProfilePhoneGuard'
import { ProfilePhoneGuardView } from '../../src/components/profile/ProfilePhoneGuardView'
import { mapPartBackendErrors } from '../../src/utils/wizardBackendErrors'
import { getWizardContentPaddingTop } from '../../src/utils/wizardHelpers'
import { useWizardScrollToTop } from '../../src/hooks/useWizardScrollToTop'
import { useWizardExitGuard, useEditDirtyBaseline } from '../../src/hooks/useWizardExitGuard'
import { hasMeaningfulPartData } from '../../src/components/ui/DraftResumePrompt'
import type { PartMutationPayload } from '../../src/api/parts'

const TOTAL_STEPS = 6

export default function NewPartListingScreen() {
  const insets = useSafeAreaInsets()
  const { hasPhone } = useProfilePhoneGuard()
  const queryClient = useQueryClient()

  const [brands, setBrands] = useState<CarBrand[]>([])
  const [publishSuccess, setPublishSuccess] = useState<{
    partId: string
    isEdit: boolean
    isPartial?: boolean
    failedCount?: number
  } | null>(null)

  useEffect(() => {
    let mounted = true
    carsApi
      .getBrands()
      .then((brandsData) => {
        if (mounted && Array.isArray(brandsData)) {
          setBrands(brandsData)
        }
      })
      .catch((err) => {
        logWarn('NewPartListingScreen:brands', err)
      })
    return () => {
      mounted = false
    }
  }, [])

  const createMutation = useMutation({
    mutationFn: (data: PartMutationPayload) => partsApi.create(data),
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => partsApi.update(id, data),
  })

  const {
    currentStep,
    formData,
    setField,
    setFields,
    setImageLedger,
    setLocation,
    nextStep: storeNextStep,
    prevStep,
    goToStep,
    reset,
  } = usePartWizardStore()

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Durable Image Reconciliation Hook (S6 / D-243 / D-247)
  const imageReconciliation = useWizardImageReconciliation({
    adapter: partsImageReconciliationAdapter,
    initialLedger: formData.imageLedger,
    onStateChange: (nextLedger) => {
      setImageLedger(nextLedger)
    },
  })

  const formLogic = usePartFormLogic(formData, setField, setLocation)

  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const setFormFieldAndClearError = (field: keyof PartFormData, value: any) => {
    setField(field, value)
    clearFieldError(field as string)
  }

  const scrollViewRef = useWizardScrollToTop(currentStep)

  const validateCurrentStep = () => {
    const result = validateStep(currentStep, formData)
    setErrors(result.errors)
    return result.isValid
  }

  const handleNext = () => {
    if (!validateCurrentStep()) return

    if (currentStep < TOTAL_STEPS) {
      storeNextStep()
    } else {
      handleSubmit()
    }
  }

  const isSubmitting =
    imageReconciliation.isReconciling ||
    createMutation.isPending ||
    updateMutation.isPending
  const isEditMode = Boolean(formData.editMode)
  const isEditDirty = useEditDirtyBaseline(isEditMode, formData, formData.editListingId ?? null)
  const hasCreateData = hasMeaningfulPartData({ currentStep, formData })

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
      reset()
      setErrors({})
    })
  }

  const getStepTitle = () => {
    switch (currentStep) {
      case 1:
        return 'البيانات والتصنيف'
      case 2:
        return 'الصور والمرفقات'
      case 3:
        return 'المواصفات والضمان'
      case 4:
        return 'توافق المركبات'
      case 5:
        return 'السعر والموقع'
      case 6:
        return 'مراجعة وتأكيد النشر'
      default:
        return 'إضافة قطعة غيار'
    }
  }

  const handleRetryFailedImages = async () => {
    if (!publishSuccess) return
    const retryRes = await imageReconciliation.retryFailed({
      listingId: publishSuccess.partId,
      isEditMode: true,
      listingSaved: true,
    })
    void invalidatePartListingQueries(queryClient, publishSuccess.partId)

    if (retryRes.imagesComplete) {
      setPublishSuccess({
        ...publishSuccess,
        isPartial: false,
        failedCount: 0,
      })
      toastService.show({
        kind: 'success',
        title: publishSuccess.isEdit ? 'تم حفظ التعديلات' : 'تم نشر إعلانك',
      })
    } else {
      setPublishSuccess({
        ...publishSuccess,
        isPartial: true,
        failedCount: retryRes.failedOperations.length,
      })
    }
  }

  const submitLockRef = useRef<boolean>(false)

  const handleSubmit = async () => {
    if (submitLockRef.current) return

    // 1. Validation loop for Steps 1-5
    for (let s = 1; s <= 5; s++) {
      const result = validateStep(s, formData)
      if (!result.isValid) {
        setErrors(result.errors)
        goToStep(s)
        return
      }
    }

    submitLockRef.current = true

    // 2. For create: upload images first so POST /parts is atomic; for edit: PATCH then reconcile
    if (formData.editMode && formData.editListingId) {
      const payload = buildPartListingPayload(formData)
      const editId = formData.editListingId
      updateMutation.mutate(
        { id: editId, data: payload },
        {
          onSuccess: async () => {
            submitLockRef.current = false
            // G3: an edited listing leaves the top of the home (the feed shows it as saved).
            forgetOwnNewListing(editId)
            imageReconciliation.setListingSaved(true, editId)

            // Reconcile images: uploads new images, attaches via /images/url, and removes deleted IDs
            const reconRes = await imageReconciliation.reconcile({
              listingId: editId,
              isEditMode: true,
              localImages: formData.images,
              existingImages: formData.existingImages,
              removedImageIds: formData.removedImageIds,
              listingSaved: true,
            })

            const targetId = String(editId)
            void invalidatePartListingQueries(queryClient, targetId)

            if (reconRes.imagesComplete) {
              setPublishSuccess({
                partId: targetId,
                isEdit: true,
                isPartial: false,
              })
            } else {
              setPublishSuccess({
                partId: targetId,
                isEdit: true,
                isPartial: true,
                failedCount: reconRes.failedOperations.length,
              })
            }
            toastService.show({ kind: 'success', title: 'تم حفظ التعديلات' })
          },
          onError: (err: unknown) => {
            submitLockRef.current = false
            handlePublishMutationError({
              error: err,
              isEdit: true,
              fallbackMessage: 'تعذر تحديث بيانات القطعة، يرجى التحقق من المدخلات',
              onRetry: handleSubmit,
              onRefetchVersion: async () => {
                const res = await partsApi.getById(editId)
                const listing = ((res as { data?: { version?: number } })?.data ?? res) as { version?: number }
                if (typeof listing?.version === 'number') {
                  setField('version', listing.version)
                }
              },
              mapBackendErrors: mapPartBackendErrors,
              onFieldErrors: (fieldErrors, firstInvalidStep) => {
                setErrors((prev) => ({ ...prev, ...fieldErrors }))
                if (firstInvalidStep !== null) {
                  goToStep(firstInvalidStep)
                }
              },
            })
          },
        }
      )
    } else {
      let uploadedImageUrls: string[] = []
      if (formData.images && formData.images.length > 0) {
        try {
          uploadedImageUrls = await uploadPartImagesForCreate(formData.images)
        } catch (uploadErr: unknown) {
          logWarn('PartsNew:UploadImages', uploadErr)
          submitLockRef.current = false
          const errStatus = (uploadErr as { response?: { status?: number } })?.response?.status
          if (errStatus === 429) {
            toastService.show({ kind: 'error', title: getPublishRateLimitErrorMessage(uploadErr) })
          } else {
            showPublishErrorDialog({
              error: uploadErr,
              fallbackMessage: 'فشل رفع إحدى الصور، يرجى التحقق من الاتصال والمحاولة مجدداً',
              onRetry: handleSubmit,
            })
          }
          return
        }
      }

      const payload = buildPartListingPayload(formData, uploadedImageUrls)
      createMutation.mutate(payload, {
        onSuccess: (res) => {
          submitLockRef.current = false
          const targetId = res.data?.id ? String(res.data.id) : ''

          if (targetId) {
            // G3: the new listing goes on top of the owner's home for this session, with the photos that were saved.
            rememberOwnNewListing('PART', res, useAuthStore.getState().user?.id, { images: uploadedImageUrls })
            void invalidatePartListingQueries(queryClient, targetId)
          } else {
            void invalidatePartListingQueries(queryClient)
          }
          reset()
          setPublishSuccess({
            partId: targetId,
            isEdit: false,
            isPartial: false,
          })
          toastService.show({ kind: 'success', title: 'تم نشر إعلانك' })
        },
        onError: (err: unknown) => {
          submitLockRef.current = false
          handlePublishMutationError({
            error: err,
            isEdit: false,
            fallbackMessage: 'تعذر نشر الإعلان، يرجى التحقق من المدخلات',
            onRetry: handleSubmit,
            mapBackendErrors: mapPartBackendErrors,
            onFieldErrors: (fieldErrors, firstInvalidStep) => {
              setErrors((prev) => ({ ...prev, ...fieldErrors }))
              if (firstInvalidStep !== null) {
                goToStep(firstInvalidStep)
              }
            },
          })
        },
      })
    }
  }

  if (!hasPhone && !formData.editMode) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ProfilePhoneGuardView
          title="إضافة قطعة غيار"
          headerVariant="glass"
          onBack={() => router.back()}
        />
      </>
    )
  }

  if (publishSuccess) {
    const isPartial = Boolean(publishSuccess.isPartial)
    const title = isPartial
      ? (publishSuccess.isEdit ? 'تم حفظ التعديل جزئياً' : 'تم نشر الإعلان')
      : (publishSuccess.isEdit ? 'تم حفظ التعديلات بنجاح!' : 'تم نشر إعلانك بنجاح!')

    const subtitle = isPartial
      ? (publishSuccess.isEdit
          ? `تم حفظ التعديلات بنجاح، لكن تعذر تحديث ${publishSuccess.failedCount || ''} من الصور.`
          : `تم نشر الإعلان بنجاح، لكن تعذر رفع ${publishSuccess.failedCount || ''} من الصور.`)
      : (publishSuccess.isEdit
          ? 'تم تحديث بيانات قطعة الغيار بنجاح في سوق ون.'
          : 'إعلانك متاح الآن للمشترين في سوق ون بسلطنة عُمان. يمكنك متابعة المشاهدات والرسائل من لوحة تحكمك.')

    return (
      <View style={s.successRoot}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <PublishSuccessView
          title={title}
          subtitle={subtitle}
          primaryAction={
            isPartial
              ? {
                  label: imageReconciliation.isReconciling
                    ? 'جاري إعادة المحاولة...'
                    : 'إعادة رفع الصور الفاشلة',
                  onPress: handleRetryFailedImages,
                  testID: 'publish-retry-failed-images-btn',
                }
              : {
                  label: 'عرض الإعلان',
                  onPress: () => {
                    const targetId = publishSuccess.partId
                    reset()
                    if (targetId) {
                      router.replace(`/parts/${targetId}`)
                    } else {
                      router.replace('/parts')
                    }
                  },
                  testID: 'publish-success-primary-btn',
                }
          }
          secondaryAction={
            isPartial
              ? {
                  label: 'عرض الإعلان',
                  onPress: () => {
                    const targetId = publishSuccess.partId
                    reset()
                    if (targetId) {
                      router.replace(`/parts/${targetId}`)
                    } else {
                      router.replace('/parts')
                    }
                  },
                  testID: 'publish-success-primary-btn',
                }
              : {
                  label: publishSuccess.isEdit ? 'الرجوع' : 'إضافة إعلان آخر',
                  onPress: () => {
                    reset()
                    if (publishSuccess.isEdit) {
                      router.back()
                    } else {
                      setPublishSuccess(null)
                    }
                  },
                  testID: 'publish-success-secondary-btn',
                }
          }
          tertiaryAction={
            isPartial
              ? {
                  label: publishSuccess.isEdit ? 'الرجوع' : 'إضافة إعلان آخر',
                  onPress: () => {
                    reset()
                    if (publishSuccess.isEdit) {
                      router.back()
                    } else {
                      setPublishSuccess(null)
                    }
                  },
                  testID: 'publish-success-secondary-btn',
                }
              : {
                  label: 'العودة للرئيسية',
                  onPress: () => {
                    reset()
                    setPublishSuccess(null)
                    router.replace('/')
                  },
                  testID: 'publish-success-tertiary-btn',
                }
          }
          onHardwareBack={() => {
            reset()
            if (publishSuccess.isEdit) {
              router.back()
            } else {
              router.replace('/parts')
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
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

        <GlassNavBar
          title={formData.editMode ? 'تعديل إعلان القطعة' : 'إضافة قطعة غيار'}
          paddingTop={insets.top}
          onBackPress={handlePrev}
          actions={[
            {
              icon: 'chatbubble-outline',
              onPress: () => router.push('/(tabs)/chat'),
              accessibilityLabel: 'الرسائل',
            },
            {
              icon: 'notifications-outline',
              onPress: () => router.push('/profile/notifications'),
              accessibilityLabel: 'الإشعارات',
            },
          ]}
        />

        <WizardKeyboardScrollView
          ref={scrollViewRef}
          style={s.scrollView}
          contentContainerStyle={[s.content, { paddingTop: getWizardContentPaddingTop(insets.top) }]}
          showsVerticalScrollIndicator={false}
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

          <WizardStepTransition stepKey={currentStep}>
            {currentStep === 1 && (
              <PartStep1Category
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
              />
            )}

            {currentStep === 2 && (
              <PartStep2Images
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
              <PartStep3Details
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
              />
            )}

            {currentStep === 4 && (
              <PartStep4Compatibility
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
              />
            )}

            {currentStep === 5 && (
              <PartStep5Pricing
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
                onLocationChange={formLogic.handleLocationChange}
              />
            )}

            {currentStep === 6 && (
              <PartStep6Review
                formData={formData}
                onEditStep={goToStep}
                brands={brands}
              />
            )}
          </WizardStepTransition>
        </WizardKeyboardScrollView>

        <WizardStickyFooter paddingBottom={Math.max(insets.bottom, 12)}>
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
                  title={
                    currentStep === TOTAL_STEPS
                      ? formData.editMode
                        ? 'حفظ التعديلات'
                        : 'نشر الإعلان الآن'
                      : 'متابعة الخطوة التالية'
                  }
                  testID={currentStep === TOTAL_STEPS ? 'wizard-submit-btn' : 'wizard-next-btn'}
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
    backgroundColor: Colors.homeBg,
  },
  successRoot: {
    flex: 1,
    backgroundColor: Colors.surface,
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
    ...Platform.select({
      ios: {
        shadowColor: Colors.primaryDark,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: { elevation: 1 },
    }),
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
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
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
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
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
})
