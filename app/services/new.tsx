import React, { useState, useRef } from 'react'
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
import { invalidateServiceListingQueries } from '../../src/screens/services/hooks/serviceQueryKeys'
import { PublishSuccessView } from '../../src/components/publish/PublishSuccessView'
import { getPublishRateLimitErrorMessage } from '../../src/utils/publishRateLimitError'
import { getMutationErrorMessage } from '../../src/utils/listing-detail/getDetailErrorKind'

import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { Spacing } from '../../src/constants/spacing'
import { GlassNavBar } from '../../src/components/ui/GlassNavBar'
import { AppButton } from '../../src/components/ui/AppButton'
import { Stepper } from '../../src/components/ui/Stepper'
import { toastService } from '../../src/store/toastStore'
import { forgetOwnNewListing, rememberOwnNewListing } from '../../src/features/home/store/ownNewListingStore'
import { useAuthStore } from '../../src/store/authStore'
import { confirmClearDraft } from '../../src/utils/confirmClearDraft'
import { uploadsApi } from '../../src/api/uploads'
import { servicesApi } from '../../src/api/services'
import { useServiceWizardStore, ServiceFormData } from '../../src/store/serviceWizardStore'
import { useServiceFormLogic } from '../../src/hooks/useServiceFormLogic'
import { reconcileEditSectionImages } from '../../src/utils/reconcileEditSectionImages'
import {
  getServiceStepFields,
  mapServiceBackendErrors,
  validateStep,
} from '../../src/hooks/useServiceValidation'
import { buildUploadFilePayload } from '../../src/utils/fileUploadHelper'
import { appendFilePart } from '../../src/utils/upload/appendFilePart'
import {
  IMAGE_UPLOAD_CONCURRENCY,
  prepareImageForUpload,
  runWithConcurrency,
} from '../../src/utils/imageUpload'
import { logWarn } from '../../src/utils/safeLog'
import { showPublishErrorDialog } from '../../src/utils/publishErrorDialog'
import { getWizardContentPaddingTop } from '../../src/utils/wizardHelpers'
import { useWizardScrollToTop } from '../../src/hooks/useWizardScrollToTop'
import { useWizardExitGuard, useEditDirtyBaseline } from '../../src/hooks/useWizardExitGuard'
import { hasMeaningfulServiceData } from '../../src/components/ui/DraftResumePrompt'

import { ServiceStep1Type } from '../../src/components/services/wizard/ServiceStep1Type'
import { ServiceStep2Images } from '../../src/components/services/wizard/ServiceStep2Images'
import { ServiceStep3Details } from '../../src/components/services/wizard/ServiceStep3Details'
import { ServiceStep4Schedule } from '../../src/components/services/wizard/ServiceStep4Schedule'
import { ServiceStep5Pricing } from '../../src/components/services/wizard/ServiceStep5Pricing'
import { ServiceStep6Review } from '../../src/components/services/wizard/ServiceStep6Review'
import { useProfilePhoneGuard } from '../../src/hooks/useProfilePhoneGuard'
import { ProfilePhoneGuardView } from '../../src/components/profile/ProfilePhoneGuardView'
import {
  ServiceBackendPayload,
  buildServiceListingPayload,
  validateAllServiceStepsBeforeSubmit,
  extractImageUrlsFromServiceFormData,
} from '../../src/utils/services/serviceWizardSubmitHelpers'
import { Service } from '../../src/types/listing.types'

const TOTAL_STEPS = 6

export default function NewServiceListingScreen() {
  const insets = useSafeAreaInsets()
  const { hasPhone } = useProfilePhoneGuard()
  const queryClient = useQueryClient()
  const [publishSuccess, setPublishSuccess] = useState<{
    serviceId: string
    isEdit: boolean
    subtitle?: string
  } | null>(null)

  const createMutation = useMutation({
    mutationFn: (data: ServiceBackendPayload) =>
      servicesApi.create(data as unknown as Partial<Service>),
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ServiceBackendPayload }) =>
      servicesApi.update(id, data as unknown as Partial<Service>),
  })

  const {
    currentStep,
    formData,
    setField,
    setLocation,
    nextStep: storeNextStep,
    prevStep,
    goToStep,
    reset,
  } = useServiceWizardStore()

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isUploadingImages, setIsUploadingImages] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  })

  const formLogic = useServiceFormLogic(formData, setField, setLocation)

  const clearFieldError = (field: string) => {
    const keysToClear =
      field === 'workingHoursOpen' || field === 'workingHoursClose'
        ? [field, 'workingHours']
        : [field]

    setErrors((prev) => {
      if (!keysToClear.some((k) => Boolean(prev[k]))) return prev
      const next = { ...prev }
      for (const k of keysToClear) {
        delete next[k]
      }
      return next
    })
  }

  const setFormFieldAndClearError = <K extends keyof ServiceFormData>(
    field: K,
    value: ServiceFormData[K]
  ) => {
    setField(field, value)
    clearFieldError(field as string)
  }

  const handlePickImagesAndClearError = async () => {
    clearFieldError('images')
    await formLogic.handlePickImages()
  }

  const handleLocationAndClearErrors = (
    govId: number,
    wilId: number,
    govNameAr: string,
    wilNameAr: string
  ) => {
    formLogic.handleLocationChange(govId, wilId, govNameAr, wilNameAr)
    setErrors((prev) => {
      if (!prev.governorateId && !prev.wilayaId) return prev
      const next = { ...prev }
      delete next.governorateId
      delete next.wilayaId
      return next
    })
  }

  const scrollViewRef = useWizardScrollToTop(currentStep)

  const validateCurrentStep = () => {
    const result = validateStep(currentStep, formData)
    const stepFields = getServiceStepFields(currentStep)
    setErrors((prev) => {
      const next = { ...prev }
      for (const field of stepFields) {
        delete next[field]
      }
      return { ...next, ...result.errors }
    })
    return result.isValid
  }

  const handleNext = () => {
    if (!validateCurrentStep()) return

    if (currentStep < TOTAL_STEPS) {
      storeNextStep()
    } else {
      promptPublishConfirmation()
    }
  }

  const isSubmitting = isUploadingImages || createMutation.isPending || updateMutation.isPending
  const isEditMode = Boolean(formData.editMode)
  const isEditDirty = useEditDirtyBaseline(isEditMode, formData, formData.editListingId ?? null)
  const hasCreateData = hasMeaningfulServiceData({ currentStep, formData })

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
        return 'نوع الخدمة ومقدمها'
      case 2:
        return 'صور الخدمة والمرفقات'
      case 3:
        return 'تفاصيل ومجالات الخدمة'
      case 4:
        return 'أوقات وجدول العمل'
      case 5:
        return 'السعر والموقع والتواصل'
      case 6:
        return 'مراجعة وتأكيد النشر'
      default:
        return 'إضافة خدمة سيارات'
    }
  }

  const promptPublishConfirmation = () => {
    const isEdit = Boolean(formData.editMode)
    toastService.confirm({
      title: isEdit ? 'تأكيد حفظ التعديلات' : 'تأكيد نشر الإعلان',
      message: isEdit
        ? 'هل أنت متأكد من رغبتك في حفظ التعديلات وتحديث بيانات الخدمة؟'
        : 'هل راجعت كافة تفاصيل الخدمة وترغب في نشر الإعلان الآن؟',
      intent: 'primary',
      confirmLabel: isEdit ? 'حفظ التعديلات' : 'نشر الآن',
      cancelLabel: 'مراجعة البيانات',
      onConfirm: () => handleSubmit(),
    })
  }

  const submitLockRef = useRef<boolean>(false)

  const handleSubmit = async () => {
    if (submitLockRef.current) return

    // 1. Validation loop for Steps 1-5 via extracted helper
    const validationCheck = validateAllServiceStepsBeforeSubmit(formData)
    if (!validationCheck.isValid) {
      setErrors(validationCheck.errors)
      if (validationCheck.invalidStep !== null) {
        goToStep(validationCheck.invalidStep)
      }
      return
    }

    submitLockRef.current = true
    setErrors({})
    setIsUploadingImages(true)

    // 2. Upload local images
    let finalImageUrls: string[] = []
    const newImageUrls: string[] = []

    try {
      finalImageUrls = extractImageUrlsFromServiceFormData(formData.existingImages)

      if (formData.images && formData.images.length > 0) {
        const localCount = formData.images.filter((img) => {
          const uri = typeof img === 'string' ? img : img.uri
          return Boolean(uri && !uri.startsWith('http://') && !uri.startsWith('https://'))
        }).length
        let completedLocal = 0
        setUploadProgress({ done: 0, total: localCount })

        const results = await runWithConcurrency(
          formData.images,
          IMAGE_UPLOAD_CONCURRENCY,
          async (img) => {
            const uri = typeof img === 'string' ? img : img.uri
            if (!uri) return { finalUrl: null as string | null, isNew: false }

            if (uri.startsWith('http://') || uri.startsWith('https://')) {
              return { finalUrl: uri, isNew: false }
            }

            try {
              const prepared = await prepareImageForUpload(img)
              const filePayload = buildUploadFilePayload(prepared, 'service')
              if (!filePayload) {
                completedLocal += 1
                setUploadProgress({ done: completedLocal, total: localCount })
                return { finalUrl: null as string | null, isNew: false }
              }

              const data = new FormData()
              appendFilePart(data, 'file', filePayload)
              const res = await uploadsApi.single(data)
              const resData = res.data as { url?: string; path?: string } | undefined
              const url = resData?.url ?? resData?.path ?? (res as { url?: string }).url ?? null
              completedLocal += 1
              setUploadProgress({ done: completedLocal, total: localCount })
              return { finalUrl: url, isNew: Boolean(url) }
            } catch (uploadErr: unknown) {
              logWarn('ServicesNew:UploadImage', uploadErr)
              throw uploadErr
            }
          }
        )

        for (const item of results) {
          if (item.finalUrl) {
            finalImageUrls.push(item.finalUrl)
            if (item.isNew) newImageUrls.push(item.finalUrl)
          }
        }
      }
    } catch (e: unknown) {
      logWarn('ServicesNew:UploadBeforeSubmit', e)
      submitLockRef.current = false
      showPublishErrorDialog({
        error: e,
        fallbackMessage: 'فشل رفع إحدى الصور، يرجى التحقق من الاتصال والمحاولة مجدداً',
        onRetry: handleSubmit,
      })
      setIsUploadingImages(false)
      setUploadProgress({ done: 0, total: 0 })
      return
    } finally {
      setIsUploadingImages(false)
      setUploadProgress({ done: 0, total: 0 })
    }

    // 3. Prepare payload matching backend CreateServiceDto via extracted helper
    const payload = buildServiceListingPayload(formData, finalImageUrls)

    const handleServiceMutationError = (err: any, fallbackMessage: string) => {
      submitLockRef.current = false
      if (err?.response?.status === 429) {
        toastService.show({ kind: 'error', title: getPublishRateLimitErrorMessage(err) })
        return
      }

      const mapped = mapServiceBackendErrors(err)
      if (Object.keys(mapped.fieldErrors).length > 0 && mapped.firstInvalidStep !== null) {
        setErrors(mapped.fieldErrors)
        goToStep(mapped.firstInvalidStep)
        return
      }

      showPublishErrorDialog({
        error: err,
        fallbackMessage,
        onRetry: handleSubmit,
      })
    }

    // 4. Submit Mutation (Update or Create)
    if (formData.editMode && formData.editListingId) {
      updateMutation.mutate(
        { id: formData.editListingId, data: payload },
        {
          onSuccess: async () => {
            submitLockRef.current = false
            // G3: an edited listing leaves the top of the home (the feed shows it as saved).
            forgetOwnNewListing(formData.editListingId)
            let imagesSuccess = true
            try {
              await reconcileEditSectionImages({
                listingId: formData.editListingId!,
                newImageUrls: [],
                existingImages: formData.existingImages,
                removedImageIds: formData.removedImageIds,
                removeExisting: async (_id, imgId) => {
                  try {
                    await uploadsApi.removeServiceImage(imgId)
                  } catch (e: any) {
                    if (e?.response?.status !== 404) throw e
                  }
                },
              })
            } catch (err) {
              imagesSuccess = false
              logWarn('ServicesNew:RemoveImages', err)
            }

            const targetId = formData.editListingId ? String(formData.editListingId) : ''
            if (targetId) {
              void invalidateServiceListingQueries(queryClient, targetId)
            } else {
              void invalidateServiceListingQueries(queryClient)
            }
            reset()
            setPublishSuccess({
              serviceId: targetId,
              isEdit: true,
              subtitle: imagesSuccess
                ? 'تم تحديث بيانات الخدمة بنجاح في سوق ون.'
                : 'تم حفظ التعديلات بنجاح، لكن واجهنا مشكلة في تحديث بعض الصور.',
            })
            toastService.show({ kind: 'success', title: 'تم حفظ التعديلات' })
          },
          onError: (err: any) =>
            handleServiceMutationError(err, 'تعذر تحديث بيانات الخدمة، يرجى التحقق من المدخلات'),
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: (res: any) => {
          submitLockRef.current = false
          const rawId = res?.data?.id ?? res?.id
          const serviceId = rawId ? String(rawId) : ''
          // G3: the new listing goes on top of the owner's home for this session.
          rememberOwnNewListing('SERVICE', res, useAuthStore.getState().user?.id)
          if (serviceId) {
            void invalidateServiceListingQueries(queryClient, serviceId)
          } else {
            void invalidateServiceListingQueries(queryClient)
          }
          reset()
          setPublishSuccess({
            serviceId,
            isEdit: false,
          })
          toastService.show({ kind: 'success', title: 'تم نشر إعلانك' })
        },
        onError: (err: any) =>
          handleServiceMutationError(err, 'تعذر نشر الإعلان، يرجى التحقق من المدخلات'),
      })
    }
  }

  if (!hasPhone && !formData.editMode) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ProfilePhoneGuardView
          title="إضافة خدمة سيارات"
          headerVariant="glass"
          onBack={() => router.back()}
        />
      </>
    )
  }

  if (publishSuccess) {
    return (
      <View style={s.successRoot}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <PublishSuccessView
          title={publishSuccess.isEdit ? 'تم حفظ التعديلات بنجاح!' : 'تم نشر إعلانك بنجاح!'}
          subtitle={
            publishSuccess.isEdit
              ? (publishSuccess.subtitle ?? 'تم تحديث بيانات الخدمة بنجاح في سوق ون.')
              : 'إعلان الخدمة الخاص بك متاح الآن للعملاء في سوق ون بسلطنة عُمان.'
          }
          primaryAction={{
            label: 'عرض الخدمة',
            onPress: () => {
              const targetId = publishSuccess.serviceId
              reset()
              if (targetId) {
                router.replace(`/services/${targetId}`)
              } else {
                router.replace('/services')
              }
            },
            testID: 'publish-success-primary-btn',
          }}
          secondaryAction={{
            label: publishSuccess.isEdit ? 'الرجوع' : 'إضافة خدمة أخرى',
            onPress: () => {
              reset()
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
              reset()
              router.replace('/')
            },
            testID: 'publish-success-tertiary-btn',
          }}
          onHardwareBack={() => {
            reset()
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
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

        <GlassNavBar
          title={formData.editMode ? 'تعديل إعلان الخدمة' : 'إضافة خدمة سيارات'}
          paddingTop={insets.top}
          onBackPress={handlePrev}
          actions={[
            {
              icon: 'chatbubble-outline',
              onPress: () => router.push('/(tabs)/chat' as any),
              accessibilityLabel: 'الرسائل',
            },
            {
              icon: 'notifications-outline',
              onPress: () => router.push('/profile/notifications' as any),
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
          <Stepper
            currentStep={currentStep}
            totalSteps={TOTAL_STEPS}
            title={getStepTitle()}
            variant="light"
          />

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
                testID="clear-draft-btn"
              >
                <Text style={s.clearDraftTxt}>مسح والبدء من جديد</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* ═══════════════ STEP COMPONENTS ═══════════════ */}
          <WizardStepTransition stepKey={currentStep}>
            {currentStep === 1 && (
              <ServiceStep1Type
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
              />
            )}

            {currentStep === 2 && (
              <ServiceStep2Images
                images={formData.images}
                existingImages={formData.existingImages || []}
                errors={errors}
                isUploading={formLogic.isUploading}
                onPickImages={handlePickImagesAndClearError}
                onRemoveNewImage={formLogic.handleRemoveNewImage}
                onRemoveExistingImage={formLogic.handleRemoveExistingImage}
                onMakePrimaryNew={formLogic.handleMakePrimaryNew}
                onMakePrimaryExisting={formLogic.handleMakePrimaryExisting}
              />
            )}

            {currentStep === 3 && (
              <ServiceStep3Details
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
              />
            )}

            {currentStep === 4 && (
              <ServiceStep4Schedule
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
              />
            )}

            {currentStep === 5 && (
              <ServiceStep5Pricing
                formData={formData}
                errors={errors}
                onUpdateField={setFormFieldAndClearError}
                onLocationChange={handleLocationAndClearErrors}
              />
            )}

            {currentStep === 6 && (
              <ServiceStep6Review
                formData={formData}
                onEditStep={goToStep}
              />
            )}
          </WizardStepTransition>
        </WizardKeyboardScrollView>

        {/* ── STICKY FOOTER NAVIGATION ── */}
        <WizardStickyFooter paddingBottom={Math.max(insets.bottom, 12)}>
          {isUploadingImages && uploadProgress.total > 0 ? (
            <Text testID="service-upload-progress-text" style={s.uploadProgressTxt}>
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
                  title={
                    currentStep === TOTAL_STEPS
                      ? formData.editMode
                        ? 'حفظ التعديلات'
                        : 'نشر الإعلان الآن'
                      : 'متابعة الخطوة التالية'
                  }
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
  uploadProgressTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primary,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: Spacing.space2,
  },
})
