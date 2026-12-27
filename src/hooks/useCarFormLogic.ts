import { useState, useCallback } from 'react'
import * as ImagePicker from 'expo-image-picker'
import { toastService } from '../store/toastStore'
import { CarFormData, CarFormField } from '../types/carForm.types'
import { MAX_IMAGES_BY_SECTION } from '../constants/options/imageLimits'
import { router } from 'expo-router'
import { requestPermission, mediaLibraryAdapter } from '../utils/requestPermission'
import { showErrorDialog } from '../utils/showErrorDialog'
import { useCarWizardStore } from '../store/carWizardStore'
import { countAr } from '../utils/countAr'
import { COUNT_WORDS } from '../utils/countWords'

/**
 * Shared form logic hook for car forms (custom features, image handling helpers)
 */
export function useCarFormLogic(
  formData: CarFormData,
  updateField: (field: CarFormField, value: any) => void
) {
  const [isUploading, setIsUploading] = useState(false)
  const [customFeatureInput, setCustomFeatureInput] = useState('')

  // ── Image Management ──
  const handlePickImages = useCallback(async () => {
    try {
      const permResult = await requestPermission({
        ...mediaLibraryAdapter,
        titleAr: 'إذن الوصول مطلوب',
        deniedMessageAr: 'يرجى السماح بالوصول لمعرض الصور لتتمكن من إرفاق صور السيارة',
        blockedMessageAr: 'يرجى السماح بالوصول لمعرض الصور من إعدادات الهاتف لتتمكن من إرفاق صور السيارة',
      })
      if (!permResult.granted) {
        return
      }

      setIsUploading(true)
      const currentImagesCount = (formData.images?.length || 0) + (formData.existingImages?.length || 0)
      
      if (currentImagesCount >= MAX_IMAGES_BY_SECTION.cars) {
        toastService.show({ kind: 'warning', title: `الحد الأقصى ${countAr(MAX_IMAGES_BY_SECTION.cars, COUNT_WORDS.photo)}` })
        setIsUploading(false)
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: MAX_IMAGES_BY_SECTION.cars - currentImagesCount,
      })

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newImages = [...(formData.images || []), ...result.assets]
        updateField('images', newImages)
      }
    } catch (err) {
      showErrorDialog(err, 'تعذر اختيار الصور، يرجى المحاولة مجدداً')
    } finally {
      setIsUploading(false)
    }
  }, [formData.images, formData.existingImages, updateField])

  const handleRemoveNewImage = useCallback(
    (index: number) => {
      const updated = (formData.images || []).filter((_, i) => i !== index)
      updateField('images', updated)
    },
    [formData.images, updateField]
  )

  const handleRemoveExistingImage = useCallback(
    (idOrUrl: string) => {
      const currentExisting = useCarWizardStore.getState().formData.existingImages || []
      const updated = currentExisting.filter((img: any) => {
        const match = (img.id && img.id === idOrUrl) || (img.url && img.url === idOrUrl)
        return !match
      })
      updateField('existingImages', updated)

      // Track removed ID for backend deletion without losing previous deletions
      const target = currentExisting.find(
        (img: any) => img.id === idOrUrl || img.url === idOrUrl
      )
      if (target?.id) {
        const currentRemoved = useCarWizardStore.getState().formData.removedImageIds || []
        if (!currentRemoved.includes(target.id)) {
          updateField('removedImageIds', [...currentRemoved, target.id])
        }
      }
    },
    [updateField]
  )

  // ── Features & Tags ──
  const handleToggleFeature = useCallback(
    (feature: string) => {
      const currentFeatures = formData.features || []
      if (currentFeatures.includes(feature)) {
        updateField(
          'features',
          currentFeatures.filter((f: string) => f !== feature)
        )
      } else {
        updateField('features', [...currentFeatures, feature])
      }
    },
    [formData.features, updateField]
  )

  const handleAddCustomFeature = useCallback(() => {
    if (customFeatureInput.trim()) {
      const currentFeatures = formData.features || []
      if (!currentFeatures.includes(customFeatureInput.trim())) {
        updateField('features', [...currentFeatures, customFeatureInput.trim()])
      }
      setCustomFeatureInput('')
    }
  }, [customFeatureInput, formData.features, updateField])

  const handleRemoveFeature = useCallback(
    (feature: string) => {
      const currentFeatures = formData.features || []
      updateField(
        'features',
        currentFeatures.filter((f: string) => f !== feature)
      )
    },
    [formData.features, updateField]
  )

  const handleLocationChange = useCallback(
    (govId: number, wilId: number, govNameAr: string, wilNameAr: string) => {
      updateField('governorateId', govId)
      updateField('wilayaId', wilId)
      updateField('governorateName', govNameAr)
      updateField('wilayaName', wilNameAr)
    },
    [updateField]
  )

  const handleMakePrimaryNew = useCallback(
    (index: number) => {
      if (index === 0) return
      const updated = [...(formData.images || [])]
      const [moved] = updated.splice(index, 1)
      updated.unshift(moved)
      updateField('images', updated)
    },
    [formData.images, updateField]
  )

  const handleMakePrimaryExisting = useCallback(
    (index: number) => {
      if (index === 0) return
      const updated = [...(formData.existingImages || [])]
      const [moved] = updated.splice(index, 1)
      updated.unshift(moved)
      updateField('existingImages', updated)
    },
    [formData.existingImages, updateField]
  )

  const handleCancel = useCallback(() => {
    router.back()
  }, [])

  return {
    isUploading,
    customFeatureInput,
    setCustomFeatureInput,
    handlePickImages,
    handleRemoveNewImage,
    handleRemoveExistingImage,
    handleMakePrimaryNew,
    handleMakePrimaryExisting,
    handleToggleFeature,
    handleAddCustomFeature,
    handleRemoveFeature,
    handleLocationChange,
    handleCancel,
  }
}
