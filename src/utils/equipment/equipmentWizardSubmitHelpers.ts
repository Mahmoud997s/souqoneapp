import { EquipmentFormData } from '../../types/equipmentForm.types'
import { EquipmentListing } from '../../types/equipment.types'
import { isSectionDealType } from '../../constants/options/dealType'
import { appendFilePart } from '../upload/appendFilePart'

export type EquipmentSubmitPayload = Partial<Omit<EquipmentListing, 'images'>> & {
  images?: string[]
}
import { uploadsApi } from '../../api/uploads'
import { buildUploadFilePayload } from '../fileUploadHelper'
import {
  IMAGE_UPLOAD_CONCURRENCY,
  prepareImageForUpload,
  runWithConcurrency,
  type UploadableImageInput,
} from '../imageUpload'
import { logWarn } from '../safeLog'

export interface UploadAndReconcileImagesResult {
  finalImageUrls: string[]
  newImageUrls: string[]
}

export interface UploadProgress {
  done: number
  total: number
}

/**
 * Uploads local images and reconciles with existing images for equipment wizard.
 */
export async function uploadAndReconcileEquipmentImages(
  images: Array<UploadableImageInput | { url?: string; uri?: string }> | undefined,
  existingImages: Array<string | { url?: string; uri?: string }> | undefined,
  onProgress?: (progress: UploadProgress) => void
): Promise<UploadAndReconcileImagesResult> {
  const finalImageUrls: string[] = []
  const newImageUrls: string[] = []

  // Add existing images from previous upload
  if (existingImages && existingImages.length > 0) {
    for (const img of existingImages) {
      const url = typeof img === 'string' ? img : img.url || img.uri
      if (url) finalImageUrls.push(url)
    }
  }

  // Upload newly added local images
  if (images && images.length > 0) {
    const localCount = images.filter((img) => {
      const uri = typeof img === 'string' ? img : img.uri
      return Boolean(uri && !uri.startsWith('http://') && !uri.startsWith('https://'))
    }).length
    let completedLocal = 0
    onProgress?.({ done: 0, total: localCount })

    const results = await runWithConcurrency(
      images,
      IMAGE_UPLOAD_CONCURRENCY,
      async (img) => {
        if (typeof img === 'string' && (img.startsWith('http://') || img.startsWith('https://'))) {
          return { finalUrl: img, isNew: false }
        }

        const uri = typeof img === 'string' ? img : img.uri
        if (!uri) {
          return { finalUrl: null as string | null, isNew: false }
        }

        if (uri.startsWith('http://') || uri.startsWith('https://')) {
          return { finalUrl: uri, isNew: false }
        }

        try {
          const prepared = await prepareImageForUpload(img as UploadableImageInput)
          const filePayload = buildUploadFilePayload(prepared, 'equip')
          if (!filePayload) {
            completedLocal += 1
            onProgress?.({ done: completedLocal, total: localCount })
            return { finalUrl: null as string | null, isNew: false }
          }

          const data = new FormData()
          appendFilePart(data, 'file', filePayload)
          const res = await uploadsApi.single(data)
          const resData = res.data as { url?: string; path?: string } | undefined
          const url = resData?.url ?? resData?.path ?? (res as { url?: string }).url ?? null
          completedLocal += 1
          onProgress?.({ done: completedLocal, total: localCount })
          return { finalUrl: url, isNew: Boolean(url) }
        } catch (uploadErr: unknown) {
          logWarn('EquipmentNew:UploadImage', uploadErr)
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

  return { finalImageUrls, newImageUrls }
}

/**
 * Builds the exact backend DTO payload from EquipmentFormData compatible with Partial<EquipmentListing>.
 */
export function buildEquipmentListingPayload(
  formData: EquipmentFormData,
  finalImageUrls: string[]
): EquipmentSubmitPayload {
  const payload: EquipmentSubmitPayload = {
    title: formData.title.trim(),
    description: formData.description.trim(),
    equipmentType: formData.equipmentType || undefined,
    dealType: isSectionDealType('equipment', formData.dealType) ? formData.dealType : undefined,
    make: formData.make.trim() || undefined,
    model: formData.model.trim() || undefined,
    year: formData.year ? Number(formData.year) : undefined,
    condition: formData.condition || 'USED',
    capacity: formData.capacity.trim() || undefined,
    power: formData.power.trim() || undefined,
    weight: formData.weight.trim() || undefined,
    hoursUsed: formData.hoursUsed ? Number(formData.hoursUsed) : undefined,
    features: formData.features.length > 0 ? formData.features : undefined,

    isPriceNegotiable: formData.isPriceNegotiable,
    withOperator: formData.withOperator,
    deliveryAvailable: formData.deliveryAvailable,

    governorateId: formData.governorateId ? Number(formData.governorateId) : undefined,
    wilayaId: formData.wilayaId ? Number(formData.wilayaId) : undefined,
    latitude: formData.latitude || undefined,
    longitude: formData.longitude || undefined,

    whatsappEnabled: formData.whatsappEnabled === true,
    ...(formData.editMode ? {} : { images: finalImageUrls.length > 0 ? finalImageUrls : undefined }),
  }

  if (formData.dealType === 'SALE') {
    payload.price = formData.price ? Number(formData.price) : undefined
  } else if (formData.dealType === 'RENTAL') {
    payload.dailyPrice = formData.dailyPrice ? Number(formData.dailyPrice) : undefined
    payload.monthlyPrice = formData.monthlyPrice ? Number(formData.monthlyPrice) : undefined
  } else if (formData.dealType === 'WANTED') {
    payload.budgetMin = formData.budgetMin ? Number(formData.budgetMin) : undefined
    payload.budgetMax = formData.budgetMax ? Number(formData.budgetMax) : undefined
    payload.rentalDuration = formData.rentalDuration || undefined
    payload.quantity = formData.quantity ? Number(formData.quantity) : 1
    payload.siteDetails = formData.siteDetails || undefined
  }

  return payload
}
