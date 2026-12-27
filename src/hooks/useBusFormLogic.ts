import { useState, useCallback } from 'react'
import * as ImagePicker from 'expo-image-picker'
import { toastService } from '../store/toastStore'
import { BusWizardData, useBusWizardStore } from '../store/busWizardStore'
import { MAX_IMAGES_BY_SECTION } from '../constants/options/imageLimits'
import { requestPermission, type PermissionAdapter } from '../utils/requestPermission'
import { showErrorDialog } from '../utils/showErrorDialog'
import { countAr } from '../utils/countAr'
import { COUNT_WORDS } from '../utils/countWords'

const busMediaAdapter: PermissionAdapter = {
  kind: 'mediaLibrary',
  titleAr: 'إذن الوصول مطلوب',
  deniedMessageAr: 'يرجى السماح بالوصول لمعرض الصور لتتمكن من إرفاق صور الباص',
  blockedMessageAr: 'يرجى السماح بالوصول لمعرض الصور من إعدادات الهاتف لتتمكن من إرفاق صور الباص',
  request: async () => {
    return await ImagePicker.requestMediaLibraryPermissionsAsync()
  },
}

export function useBusFormLogic(
  data: BusWizardData,
  onUpdateField: (field: keyof BusWizardData, value: any) => void
) {
  const [isUploading, setIsUploading] = useState(false)

  const handlePickImages = useCallback(async () => {
    try {
      const permission = await requestPermission(busMediaAdapter)
      if (!permission.granted) {
        return
      }

      setIsUploading(true)
      const currentCount = (data.images?.length || 0) + (data.existingImages?.length || 0)

      if (currentCount >= MAX_IMAGES_BY_SECTION.buses) {
        toastService.show({ kind: 'warning', title: `الحد الأقصى ${countAr(MAX_IMAGES_BY_SECTION.buses, COUNT_WORDS.photo)}` })
        setIsUploading(false)
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: MAX_IMAGES_BY_SECTION.buses - currentCount,
      })

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const picked = result.assets.map((asset) => asset.uri)
        const newImages = [...(data.images || []), ...picked]
        onUpdateField('images', newImages)
      }
    } catch (err: unknown) {
      showErrorDialog(err, 'تعذر اختيار الصور، حاول مرة أخرى')
    } finally {
      setIsUploading(false)
    }
  }, [data.images, data.existingImages, onUpdateField])

  const handleRemoveNewImage = useCallback(
    (index: number) => {
      const updated = (data.images || []).filter((_, i) => i !== index)
      onUpdateField('images', updated)
    },
    [data.images, onUpdateField]
  )

  const handleRemoveExistingImage = useCallback(
    (idOrUrl: string) => {
      const updated = (data.existingImages || []).filter((img: any) => {
        const match = (img.id && img.id === idOrUrl) || (img.url && img.url === idOrUrl)
        return !match
      })
      onUpdateField('existingImages', updated)

      const target = (data.existingImages || []).find(
        (img: any) => img.id === idOrUrl || img.url === idOrUrl
      )
      if (target?.id) {
        // Read latest state from store to prevent stale closure race conditions
        const latestRemoved = useBusWizardStore.getState().data.removedImageIds || []
        onUpdateField('removedImageIds', [...latestRemoved, target.id])
      }
    },
    [data.existingImages, onUpdateField]
  )

  const handleMakePrimaryNew = useCallback(
    (index: number) => {
      if (index === 0) return
      const updated = [...(data.images || [])]
      const [moved] = updated.splice(index, 1)
      updated.unshift(moved)
      onUpdateField('images', updated)
    },
    [data.images, onUpdateField]
  )

  const handleMakePrimaryExisting = useCallback(
    (index: number) => {
      if (index === 0) return
      const updated = [...(data.existingImages || [])]
      const [moved] = updated.splice(index, 1)
      updated.unshift(moved)
      onUpdateField('existingImages', updated)
    },
    [data.existingImages, onUpdateField]
  )

  return {
    isUploading,
    handlePickImages,
    handleRemoveNewImage,
    handleRemoveExistingImage,
    handleMakePrimaryNew,
    handleMakePrimaryExisting,
  }
}
