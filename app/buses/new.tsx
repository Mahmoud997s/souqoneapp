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
import { invalidateBusListingQueries } from '../../src/utils/listing-detail/busQueryKeys'
import { PublishSuccessView } from '../../src/components/publish/PublishSuccessView'
import { getPublishRateLimitErrorMessage } from '../../src/utils/publishRateLimitError'
import { showPublishErrorDialog, handlePublishMutationError } from '../../src/utils/publishErrorDialog'
import { getWizardContentPaddingTop } from '../../src/utils/wizardHelpers'
import { useWizardScrollToTop } from '../../src/hooks/useWizardScrollToTop'
import { useWizardExitGuard, useEditDirtyBaseline } from '../../src/hooks/useWizardExitGuard'
import { hasMeaningfulBusData } from '../../src/components/ui/DraftResumePrompt'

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
import { busesApi } from '../../src/api/buses'
import { useBusWizardStore, BusWizardData } from '../../src/store/busWizardStore'
import { useBusFormLogic } from '../../src/hooks/useBusFormLogic'
import { validateStep } from '../../src/hooks/useBusValidation'
import { buildBusPayload } from '../../src/utils/busPayload'
import { logWarn } from '../../src/utils/safeLog'
import { reconcileEditSectionImages } from '../../src/utils/reconcileEditSectionImages'
import { buildUploadFilePayload } from '../../src/utils/fileUploadHelper'
import { appendFilePart } from '../../src/utils/upload/appendFilePart'
import {
  IMAGE_UPLOAD_CONCURRENCY,
  prepareImageForUpload,
  runWithConcurrency,
} from '../../src/utils/imageUpload'
import { isOptimisticLockError } from '../../src/hooks/listing-detail/useUpdateCarListing'
import { mapBusBackendErrors } from '../../src/utils/wizardBackendErrors'

import { BusStep1TypeCategory } from '../../src/components/buses/wizard/BusStep1TypeCategory'
import { BusStep2Images } from '../../src/components/buses/wizard/BusStep2Images'
import { BusStep3Details } from '../../src/components/buses/wizard/BusStep3Details'
import { BusStep4Pricing } from '../../src/components/buses/wizard/BusStep4Pricing'
import { BusStep5Location } from '../../src/components/buses/wizard/BusStep5Location'
import { BusStep6Review } from '../../src/components/buses/wizard/BusStep6Review'
import { useProfilePhoneGuard } from '../../src/hooks/useProfilePhoneGuard'
import { ProfilePhoneGuardView } from '../../src/components/profile/ProfilePhoneGuardView'

const TOTAL_STEPS = 6

export default function NewBusListingScreen() {
  const insets = useSafeAreaInsets()
  const { hasPhone } = useProfilePhoneGuard()
  const queryClient = useQueryClient()

  const {
    currentStep,
    data,
    errors,
    editMode,
    editListingId,
    editVersion,
    setStep,
    nextStep: storeNextStep,
    prevStep,
    setData,
    setLocation,
    setErrors,
    clearError,
    reset,
  } = useBusWizardStore()

  const [isUploadingImages, setIsUploadingImages] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  })
  const [publishSuccess, setPublishSuccess] = useState<{
    busId: string
    isEdit: boolean
    subtitle?: string
  } | null>(null)

  const handleUpdateField = (field: keyof BusWizardData, value: any) => {
    setData({ [field]: value })
    clearError(field as string)
  }

  const formLogic = useBusFormLogic(data, handleUpdateField)

  const createMutation = useMutation({
    mutationFn: (payload: any) => busesApi.create(payload),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => busesApi.update(id, payload),
  })

  const scrollViewRef = useWizardScrollToTop(currentStep)

  const validateCurrentStep = () => {
    const result = validateStep(currentStep, data)
    if (!result.isValid) {
      setErrors(result.errors)
      return false
    }
    return true
  }

  const handleNext = () => {
    if (!validateCurrentStep()) return

    if (currentStep < TOTAL_STEPS) {
      storeNextStep()
    } else {
      handleConfirmSubmit()
    }
  }

  const isSubmitting = isUploadingImages || createMutation.isPending || updateMutation.isPending
  const isEditMode = Boolean(editMode)
  const isEditDirty = useEditDirtyBaseline(isEditMode, data, editListingId ?? null)
  const hasCreateData = hasMeaningfulBusData({ currentStep, data, editMode })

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
        return 'نوع وفئة الحافلة'
      case 2:
        return 'الصور والمرفقات'
      case 3:
        return 'المواصفات والتفاصيل'
      case 4:
        return 'التسعير والعقد'
      case 5:
        return 'الموقع وبيانات التواصل'
      case 6:
        return 'مراجعة وتأكيد النشر'
      default:
        return 'إضافة إعلان حافلة'
    }
  }

  const handleConfirmSubmit = () => {
    if (editMode) {
      executeSubmit()
    } else {
      toastService.confirm({
        title: 'تأكيد النشر',
        message: 'هل أنت متأكد من صحة كافة البيانات وترغب في نشر الإعلان الآن؟',
        intent: 'primary',
        confirmLabel: 'نشر',
        cancelLabel: 'مراجعة',
        onConfirm: () => executeSubmit(),
      })
    }
  }

  const submitLockRef = useRef<boolean>(false)

  const executeSubmit = async () => {
    if (submitLockRef.current) return

    // 0. Edit needs the listing's `version` (the API rejects PATCH without it). A draft restored
    //    from storage by an older app build has none -> ask the user to reopen the listing.
    if (editMode && editVersion == null) {
      toastService.show({
        kind: 'warning',
        title: 'تعذر تحديد نسخة الإعلان الحالية، يرجى فتح الإعلان من جديد والضغط على تعديل',
      })
      return
    }

    // 1. Validation loop for Steps 1-5
    for (let s = 1; s <= 5; s++) {
      const result = validateStep(s, data)
      if (!result.isValid) {
        setErrors(result.errors)
        setStep(s)
        return
      }
    }

    submitLockRef.current = true
    setIsUploadingImages(true)

    // 2. Upload local images
    const finalImageUrls: string[] = []
    const newImageUrls: string[] = []

    try {
      if (data.existingImages && data.existingImages.length > 0) {
        for (const img of data.existingImages) {
          const url = typeof img === 'string' ? img : img.url || img.uri
          if (url) finalImageUrls.push(url)
        }
      }

      if (data.images && data.images.length > 0) {
        const localCount = data.images.filter((img) => {
          const uri = typeof img === 'string' ? img : img.uri || img.url
          return Boolean(uri && !uri.startsWith('http://') && !uri.startsWith('https://'))
        }).length
        let completedLocal = 0
        setUploadProgress({ done: 0, total: localCount })

        const results = await runWithConcurrency(
          data.images,
          IMAGE_UPLOAD_CONCURRENCY,
          async (img) => {
            const uri = typeof img === 'string' ? img : img.uri || img.url
            if (!uri) return { finalUrl: null as string | null, isNew: false }

            if (uri.startsWith('http://') || uri.startsWith('https://')) {
              return { finalUrl: uri, isNew: false }
            }

            const prepared = await prepareImageForUpload(img)
            const filePayload = buildUploadFilePayload(prepared, 'bus')
            if (!filePayload) {
              completedLocal += 1
              setUploadProgress({ done: completedLocal, total: localCount })
              return { finalUrl: null as string | null, isNew: false }
            }

            const uploadData = new FormData()
            appendFilePart(uploadData, 'file', filePayload)
            const res = await uploadsApi.single(uploadData)
            const resData = res.data as { url?: string; path?: string } | undefined
            const url = resData?.url ?? resData?.path ?? (res as { url?: string }).url ?? null
            completedLocal += 1
            setUploadProgress({ done: completedLocal, total: localCount })
            return { finalUrl: url, isNew: Boolean(url) }
          }
        )

        for (const item of results) {
          if (item.finalUrl) {
            finalImageUrls.push(item.finalUrl)
            if (item.isNew) newImageUrls.push(item.finalUrl)
          }
        }
      }
    } catch (uploadErr: unknown) {
      logWarn('BusesNew:UploadImages', uploadErr)
      submitLockRef.current = false
      const errStatus = (uploadErr as { response?: { status?: number } })?.response?.status
      if (errStatus === 429) {
        toastService.show({ kind: 'error', title: getPublishRateLimitErrorMessage(uploadErr) })
      } else {
        showPublishErrorDialog({
          error: uploadErr,
          fallbackMessage: 'فشل رفع إحدى الصور، يرجى التحقق من الاتصال والمحاولة مجدداً',
          onRetry: executeSubmit,
        })
      }
      setIsUploadingImages(false)
      setUploadProgress({ done: 0, total: 0 })
      return
    } finally {
      setIsUploadingImages(false)
      setUploadProgress({ done: 0, total: 0 })
    }

    // 3. Prepare payload matching backend CreateBusListingDto
    const payload = buildBusPayload(data)

    // 4. Submit Mutation (Update or Create)
    if (editMode && editListingId) {
      updateMutation.mutate(
        { id: editListingId, payload: { ...payload, version: editVersion } },
        {
          onSuccess: async () => {
            submitLockRef.current = false
            // G3: an edited listing leaves the top of the home (the feed shows it as saved).
            forgetOwnNewListing(editListingId)
            let imagesSuccess = true
            try {
              await reconcileEditSectionImages({
                listingId: editListingId,
                newImageUrls,
                existingImages: data.existingImages,
                removedImageIds: data.removedImageIds,
                attachNew: (id, urls) => busesApi.addImages(id, urls),
                reorderExisting: (id, imageIds) => uploadsApi.reorderBusImages(id, imageIds),
                removeExisting: (_id, imgId) => busesApi.removeImage(imgId),
              })
            } catch (err) {
              imagesSuccess = false
              logWarn('BusesNew:UpdateImages', err)
            }

            const targetId = String(editListingId)
            void invalidateBusListingQueries(queryClient, targetId)
            reset()
            setPublishSuccess({
              busId: targetId,
              isEdit: true,
              subtitle: imagesSuccess
                ? 'تم تحديث بيانات الحافلة بنجاح في سوق ون.'
                : 'تم حفظ التعديلات ولكن تعذر تحديث بعض الصور، يمكنك تعديل الإعلان وإعادة رفعها.',
            })
            toastService.show({ kind: 'success', title: 'تم حفظ التعديلات' })
          },
          onError: (err: unknown) => {
            submitLockRef.current = false
            handlePublishMutationError({
              error: err,
              isEdit: true,
              fallbackMessage: 'تعذر تحديث بيانات الحافلة، يرجى التحقق من المدخلات',
              onRetry: executeSubmit,
              onRefetchVersion: async () => {
                const res = await busesApi.getById(editListingId)
                const listing = ((res as { data?: { version?: number } })?.data ?? res) as { version?: number }
                if (typeof listing?.version === 'number') {
                  useBusWizardStore.setState({ editVersion: listing.version })
                }
              },
              mapBackendErrors: mapBusBackendErrors,
              onFieldErrors: (fieldErrors, firstInvalidStep) => {
                setErrors({ ...useBusWizardStore.getState().errors, ...fieldErrors })
                if (firstInvalidStep !== null) {
                  setStep(firstInvalidStep)
                }
              },
            })
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: async (res: any) => {
          submitLockRef.current = false
          const rawId = res?.data?.id ?? res?.id
          const targetId = rawId ? String(rawId) : ''
          let imagesSuccess = true
          if (targetId && newImageUrls.length > 0) {
            try {
              await busesApi.addImages(targetId, newImageUrls)
            } catch (imgErr) {
              imagesSuccess = false
              logWarn('BusesNew:AddImages', imgErr)
            }
          }

          // G3: the new listing goes on top of the owner's home for this session, with the photos that were saved.
          rememberOwnNewListing('BUS', res, useAuthStore.getState().user?.id, {
            images: imagesSuccess ? newImageUrls : [],
          })
          void invalidateBusListingQueries(queryClient, targetId || undefined)
          reset()
          setPublishSuccess({
            busId: targetId,
            isEdit: false,
            subtitle: imagesSuccess
              ? undefined
              : 'تم نشر الحافلة ولكن تعذر ربط بعض الصور، يمكنك تعديل الإعلان وإعادة رفعها.',
          })
          toastService.show({ kind: 'success', title: 'تم نشر إعلانك' })
        },
        onError: (err: unknown) => {
          submitLockRef.current = false
          handlePublishMutationError({
            error: err,
            isEdit: false,
            fallbackMessage: 'تعذر نشر الإعلان، يرجى التحقق من المدخلات',
            onRetry: executeSubmit,
            mapBackendErrors: mapBusBackendErrors,
            onFieldErrors: (fieldErrors, firstInvalidStep) => {
              setErrors({ ...useBusWizardStore.getState().errors, ...fieldErrors })
              if (firstInvalidStep !== null) {
                setStep(firstInvalidStep)
              }
            },
          })
        },
      })
    }
  }

  if (publishSuccess) {
    return (
      <View style={s.successRoot}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <PublishSuccessView
          title={publishSuccess.isEdit ? 'تم حفظ تعديلات الحافلة بنجاح!' : 'تم نشر إعلان الحافلة بنجاح!'}
          subtitle={
            publishSuccess.subtitle ??
            'إعلانك متاح الآن للمشترين في سوق ون بسلطنة عُمان. يمكنك متابعة المشاهدات والرسائل من لوحة تحكمك.'
          }
          primaryAction={{
            label: 'عرض الحافلة',
            onPress: () => {
              const targetId = publishSuccess.busId
              reset()
              setPublishSuccess(null)
              if (targetId) {
                router.replace(`/buses/${targetId}`)
              } else {
                router.replace('/buses')
              }
            },
            testID: 'publish-success-primary-btn',
          }}
          secondaryAction={{
            label: publishSuccess.isEdit ? 'الرجوع للحافلات' : 'إضافة حافلة أخرى',
            onPress: () => {
              const wasEdit = publishSuccess.isEdit
              reset()
              setPublishSuccess(null)
              if (wasEdit) {
                router.replace('/buses')
              }
            },
            testID: 'publish-success-secondary-btn',
          }}
          tertiaryAction={{
            label: 'العودة للرئيسية',
            onPress: () => {
              reset()
              setPublishSuccess(null)
              router.replace('/')
            },
            testID: 'publish-success-tertiary-btn',
          }}
          onHardwareBack={() => {
            reset()
            setPublishSuccess(null)
            router.replace('/buses')
            return true
          }}
        />
      </View>
    )
  }

  if (!hasPhone && !editMode) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ProfilePhoneGuardView
          title="إضافة حافلة"
          headerVariant="glass"
          onBack={() => router.back()}
        />
      </>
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
          title={editMode ? 'تعديل إعلان الحافلة' : 'إضافة حافلة'}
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
            {!editMode && (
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
              <BusStep1TypeCategory
                data={data}
                errors={errors}
                onUpdateField={handleUpdateField}
              />
            )}

            {currentStep === 2 && (
              <BusStep2Images
                images={data.images}
                existingImages={data.existingImages || []}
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
              <BusStep3Details
                data={data}
                errors={errors}
                onUpdateField={handleUpdateField}
              />
            )}

            {currentStep === 4 && (
              <BusStep4Pricing
                data={data}
                errors={errors}
                onUpdateField={handleUpdateField}
              />
            )}

            {currentStep === 5 && (
              <BusStep5Location
                data={data}
                errors={errors}
                onUpdateField={handleUpdateField}
                onLocationChange={setLocation}
              />
            )}

            {currentStep === 6 && (
              <BusStep6Review
                data={data}
                onEditStep={(step) => setStep(step)}
              />
            )}
          </WizardStepTransition>
        </WizardKeyboardScrollView>

        {/* ── STICKY FOOTER NAVIGATION ── */}
        <WizardStickyFooter paddingBottom={Math.max(insets.bottom, 12)}>
          {isUploadingImages && uploadProgress.total > 0 ? (
            <Text testID="bus-upload-progress-text" style={s.uploadProgressTxt}>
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
                      ? editMode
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
