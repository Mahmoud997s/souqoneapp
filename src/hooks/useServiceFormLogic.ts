import { useState, useCallback } from 'react'
import * as ImagePicker from 'expo-image-picker'
import { toastService } from '../store/toastStore'
import { ServiceFormData, ServiceImageItem } from '../store/serviceWizardStore'
import { MAX_IMAGES_BY_SECTION } from '../constants/options/imageLimits'
import { router } from 'expo-router'
import { requestPermission, mediaLibraryAdapter, type PermissionAdapter } from '../utils/requestPermission'
import { countAr } from '../utils/countAr'
import { COUNT_WORDS } from '../utils/countWords'

const serviceMediaLibraryAdapter: PermissionAdapter = {
  ...mediaLibraryAdapter,
  deniedMessageAr: 'يرجى السماح بالوصول لمعرض الصور لتتمكن من إرفاق صور الخدمة',
  blockedMessageAr:
    'يرجى السماح بالوصول لمعرض الصور من إعدادات الهاتف لتتمكن من إرفاق صور الخدمة',
}

/**
 * Shared form logic hook for services form (image picking, removal, primary reordering, location changes)
 */
export function useServiceFormLogic(
  formData: ServiceFormData,
  setField: <K extends keyof ServiceFormData>(field: K, value: ServiceFormData[K]) => void,
  setLocation: (governorateId: number, wilayaId: number, governorateNameAr: string, wilayaNameAr: string) => void
) {
  const [isUploading, setIsUploading] = useState(false)

  const handlePickImages = useCallback(async () => {
    try {
      const permission = await requestPermission(serviceMediaLibraryAdapter)
      if (!permission.granted) {
        return
      }

      setIsUploading(true)
      const currentImagesCount = (formData.images?.length || 0) + (formData.existingImages?.length || 0)

      if (currentImagesCount >= MAX_IMAGES_BY_SECTION.services) {
        toastService.show({ kind: 'warning', title: `الحد الأقصى ${countAr(MAX_IMAGES_BY_SECTION.services, COUNT_WORDS.photo)}` })
        setIsUploading(false)
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: MAX_IMAGES_BY_SECTION.services - currentImagesCount,
      })

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const picked: ServiceImageItem[] = result.assets.map((asset) => ({
          uri: asset.uri,
          isPrimary: false,
        }))
        const newImages = [...(formData.images || []), ...picked]
        setField('images', newImages)
      }
    } catch (err) {
      toastService.show({ kind: 'error', title: 'تعذر اختيار الصور، حاول مرة أخرى' })
    } finally {
      setIsUploading(false)
    }
  }, [formData.images, formData.existingImages, setField])

  const handleRemoveNewImage = useCallback(
    (index: number) => {
      const updated = (formData.images || []).filter((_, i) => i !== index)
      setField('images', updated)
    },
    [formData.images, setField]
  )

  const handleRemoveExistingImage = useCallback(
    (idOrUrl: string) => {
      const updated = (formData.existingImages || []).filter((img) => {
        const match = (img.id && img.id === idOrUrl) || (img.url && img.url === idOrUrl)
        return !match
      })
      setField('existingImages', updated)

      const target = (formData.existingImages || []).find(
        (img) => img.id === idOrUrl || img.url === idOrUrl
      )
      if (target?.id) {
        setField('removedImageIds', [...(formData.removedImageIds || []), target.id])
      }
    },
    [formData.existingImages, formData.removedImageIds, setField]
  )

  const handleMakePrimaryNew = useCallback(
    (index: number) => {
      if (index === 0) return
      const updated = [...(formData.images || [])]
      const [moved] = updated.splice(index, 1)
      updated.unshift(moved)
      setField('images', updated)
    },
    [formData.images, setField]
  )

  const handleMakePrimaryExisting = useCallback(
    (index: number) => {
      if (index === 0) return
      const updated = [...(formData.existingImages || [])]
      const [moved] = updated.splice(index, 1)
      updated.unshift(moved)
      setField('existingImages', updated)
    },
    [formData.existingImages, setField]
  )

  const handleLocationChange = useCallback(
    (govId: number, wilId: number, govNameAr: string, wilNameAr: string) => {
      setLocation(govId, wilId, govNameAr, wilNameAr)
    },
    [setLocation]
  )

  const handleCancel = useCallback(() => {
    router.back()
  }, [])

  return {
    isUploading,
    handlePickImages,
    handleRemoveNewImage,
    handleRemoveExistingImage,
    handleMakePrimaryNew,
    handleMakePrimaryExisting,
    handleLocationChange,
    handleCancel,
  }
}
